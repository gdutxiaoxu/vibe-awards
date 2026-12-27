import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { mkdtemp, readFile, writeFile, utimes } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { demo } from '../src/awards.js'
import { present } from '../src/presentation.js'
import { cleanStory } from '../src/story.js'
import { sample } from '../src/sample.js'
import { personalize } from '../src/lines.js'
const exec = promisify(execFile)
const dir = () => mkdtemp(join(tmpdir(), 'vibe editions-'))
const cli = (cwd, args, env = {}) =>
  exec(process.execPath, [resolve('bin/vibe-awards.js'), ...args], {
    cwd,
    env: { ...process.env, VIBE_AI_BASE_URL: '', VIBE_AI_MODEL: '', VIBE_AI_KEY: '', ...env },
  })
const json = async (root, name) => JSON.parse(await readFile(join(root, name, 'awards.json'), 'utf8'))
for (const lang of ['zh', 'en'])
  test(
    'enhanced preview keeps local metrics and validates the complete bilingual script ' + lang,
    async () => {
      const base = demo(2026, lang)
      const local = present(base, { lang })
      const result = present(base, { lang, ...(await personalize(base, { enhanced: true, lang })) })
      assert.deepEqual(
        result.awards.map((a) => [a.id, a.title, a.value, a.basis]),
        local.awards.map((a) => [a.id, a.title, a.value, a.basis]),
      )
      for (const list of [result.awards, result.alternate])
        assert.ok(list.every((a) => a.lineSource === 'sample'))
      for (const locale of ['zh', 'en']) {
        assert.equal(result.stories[locale].fields.length, 5)
        assert.equal(result.stories[locale].script.length, 6)
        assert.equal(local.stories[locale].source, 'built-in')
        assert.deepEqual(result.stories[locale].evidence, ['test', 'phrase'])
      }
    },
  )
test('invalid story fields, unknown evidence and incomplete scripts fall back independently', () => {
  const base = demo(2026)
  const story = cleanStory(
    {
      evidence: ['fake'],
      zh: {
        special: '虚构奖',
        portrait: '好奇心',
        summary: '<script>',
        social: '超过了１００％',
        script: ['半句'],
      },
      en: { summary: '中文' },
    },
    base,
  )
  assert.deepEqual(story, { zh: { portrait: '好奇心' }, evidence: [] })
  const r = present(base, { story, origin: 'custom' })
  assert.equal(r.stories.zh.portrait, '好奇心')
  assert.equal(r.stories.zh.script.length, 6)
  assert.equal(r.stories.en.source, 'built-in')
  assert.deepEqual(r.stories.zh.evidence, ['persona'])
})
test('CLI imports an Agent edition, lists reports newest first and rejects incompatible flags', async () => {
  const cwd = await dir()
  await writeFile(join(cwd, 'lines.json'), JSON.stringify(sample('zh')))
  await cli(cwd, ['--demo', '--out', 'one'])
  await utimes(join(cwd, 'one', 'index.html'), 1, 1)
  await cli(cwd, ['--demo', '--out', 'two', '--lines', 'lines.json'])
  const r = await json(cwd, 'two')
  assert.equal(r.stories.zh.source, 'custom')
  assert.ok(r.awards.every((a) => a.lineSource === 'custom'))
  const { stdout } = await cli(cwd, ['list'])
  assert.ok(stdout.indexOf(join('two', 'index.html')) < stdout.indexOf(join('one', 'index.html')))
  for (const args of [
    ['--enhanced'],
    ['--demo', '--ai', '--enhanced'],
    ['--style', 'roast'],
    ['--ai', '--style', 'other'],
    ['--demo', '--out', 'one'],
    ['view', 'missing'],
    ['doctor', '--ai'],
  ])
    await assert.rejects(cli(cwd, args))
})
test('API CLI uses the requested style, limits outgoing data and reports fallback truthfully', async (t) => {
  const cwd = await dir()
  const requests = []
  const server = createServer(async (req, res) => {
    let text = ''
    for await (const chunk of req) text += chunk
    requests.push(JSON.parse(text))
    const result = requests.length === 1 ? sample('en') : { story: { en: { summary: '<bad>' } } }
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(result) } }] }))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const env = {
    VIBE_AI_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1',
    VIBE_AI_MODEL: 'test',
    VIBE_AI_KEY: 'sample-private-key',
  }
  const args = ['--demo', '--lang', 'en', '--ai', '--style', 'narrator', '--out']
  await cli(cwd, [...args, 'first'], env)
  assert.match(requests[0].messages[0].content, /voice: narrator/)
  const facts = JSON.parse(requests[0].messages[1].content)
  assert.deepEqual(Object.keys(facts).sort(), ['awards', 'messages', 'sessions'])
  const r = await json(cwd, 'first')
  assert.equal(r.stories.en.source, 'ai')
  assert.equal(r.stories.en.fields.length, 5)
  assert.doesNotMatch(await readFile(join(cwd, 'first', 'index.html'), 'utf8'), /sample-private-key/)
  const fail = await cli(cwd, [...args, 'fallback'], env)
  assert.match(fail.stderr, /built-in/)
  assert.equal((await json(cwd, 'fallback')).stories.en.source, 'built-in')
  await cli(cwd, ['--demo', '--enhanced', '--out', 'local'], env)
  assert.equal(requests.length, 2)
})

test('CLI defaults to the Chinese sample and matches the script reveal to the phrase', async () => {
  const root = await dir()
  await cli(root, ['--demo', '--enhanced', '--out', 'sample'])
  const data = await json(root, 'sample')
  assert.equal(data.stories.zh.script[4], data.awards[0].title + '。')
  assert.equal(data.stories.zh.portrait, sample('zh').story.zh.portrait)
})
