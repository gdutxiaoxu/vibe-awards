import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { join } from 'node:path'
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises'
import { personalize, cleanLines } from '../src/lines.js'
import { present } from '../src/presentation.js'
import { demo, analyze } from '../src/awards.js'
import { locations } from '../src/readers.js'
import { pageHTML } from '../src/render.js'
import { execFileSync } from 'node:child_process'

await mkdir('.local', { recursive: true })
const temp = () => mkdtemp('.local/v2-test-')
const fixture = { phrase: { zh: '按下回车，我就收工。', en: 'My last keystroke signs off the day.' } }
test('Antigravity reads all three Google roots once per conversation, missing dates stay excluded', async () => {
  const home = await temp(),
    paths = locations(home)
  const record = {
    source: 'USER_EXPLICIT',
    type: 'USER_INPUT',
    step_index: 0,
    created_at: '2026-07-11T10:50:00Z',
    content: '<USER_REQUEST>ship it</USER_REQUEST>',
  }
  for (const [i, root] of paths.antigravity.entries()) {
    const dir = join(root, 'conv-' + i, '.system_generated', 'logs')
    await mkdir(dir, { recursive: true })
    const rows = [
      record,
      record,
      { ...record, step_index: 1, source: 'MODEL' },
      { ...record, step_index: 2, type: 'PLANNER_RESPONSE' },
      { ...record, step_index: 3, created_at: null },
      { ...record, step_index: 4, is_subagent: true },
    ]
    await writeFile(join(dir, 'transcript.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n'))
    if (!i)
      await writeFile(
        join(dir, 'transcript_full.jsonl'),
        [...rows, { ...record, step_index: 5 }].map((r) => JSON.stringify(r)).join('\n'),
      )
    await writeFile(join(dir, 'summary.jsonl'), JSON.stringify({ ...record, step_index: 9 }))
  }
  const report = await analyze({ paths, selected: ['antigravity'], year: 2026 })
  assert.equal(report.sessions, 3)
  assert.equal(report.messages, 4)
  assert.equal(report.sources.antigravity.malformed, 3)
  assert.equal(report.sources.antigravity.estimated, 0)
  assert.equal(report.awards[0].title, 'ship it')
  assert.equal(report.awards[0].value, 4)
})
test('bilingual demo and real phrases keep identical metrics across locales', () => {
  for (const lang of ['zh', 'en']) {
    const data = demo(2026, lang)
    const report = present(data, { lang: 'en', theme: 'arcade' })
    assert.deepEqual(
      report.awards.map((a) => a.value),
      report.alternate.map((a) => a.value),
    )
    assert.equal(report.awards[0].title, lang === 'zh' ? '帮忙提交一下' : 'ship it')
    assert.equal(report.awards[0].unit, 'times')
    for (const a of report.awards)
      assert.doesNotMatch([a.line, a.label, a.basis, a.unit].join(''), /\p{Script=Han}/u)
  }
})
test('AI refuses non-caption fields, tags, numeric claims, invalid languages and oversized text', () => {
  const data = demo(2026)
  assert.deepEqual(
    cleanLines(
      {
        ...fixture,
        unknown: fixture.phrase,
        git: { zh: '<script>', en: 'My 35 commits' },
        test: { zh: '中文'.repeat(20), en: '中文' },
        days: { zh: 'hello', en: 'https://example.com' },
      },
      data,
    ),
    fixture,
  )
})
test('AI makes one minimal HTTP request, accepts partial bilingual output, keeps keys private', async (t) => {
  let request, auth, url
  const server = createServer(async (req, res) => {
    url = req.url
    auth = req.headers.authorization
    let raw = ''
    for await (const part of req) raw += part
    request = JSON.parse(raw)
    res.end(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({ ...fixture, phrase: { ...fixture.phrase, value: 1337 } }),
            },
          },
        ],
      }),
    )
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const data = demo(2026, 'en')
  data.sources.secret = 'DO_NOT_SEND'
  data.awards[0].basis = 'PRIVATE_BASIS'
  const env = {
    VIBE_AI_BASE_URL: 'http://127.0.0.1:' + server.address().port + '/v1/',
    VIBE_AI_KEY: 'PRIVATE_KEY',
    VIBE_AI_MODEL: 'demo',
  }
  const warnings = []
  const result = await personalize(data, { ai: true }, env, (s) => warnings.push(s))
  assert.equal(auth, 'Bearer PRIVATE_KEY')
  assert.equal(url, '/v1/chat/completions')
  assert.doesNotMatch(JSON.stringify(request), /DO_NOT_SEND|PRIVATE_BASIS|PRIVATE_KEY/)
  const facts = JSON.parse(request.messages[1].content)
  assert.deepEqual(Object.keys(facts).sort(), ['awards', 'messages', 'sessions'])
  assert.deepEqual(facts.awards[0], { id: 'phrase', value: 486, phrase: 'ship it' })
  assert.deepEqual(result.lines, fixture)
  assert.equal(warnings.length, 1)
  const report = present(data, { lang: 'en', ...result })
  assert.equal(report.awards[0].line, fixture.phrase.en)
  assert.equal(report.awards[0].value, 486)
  assert.equal(report.awards[1].lineSource, undefined)
  assert.equal(report.alternate[0].line, fixture.phrase.zh)
  assert.doesNotMatch(await pageHTML(report), /PRIVATE_KEY/)
})
test('offline by default, no redirect or non-local plaintext, failures use built-ins', async (t) => {
  let calls = 0
  const server = createServer((req, res) => {
    calls++
    if (req.url.includes('redirect')) res.writeHead(302, { Location: '/target' })
    res.end('not JSON')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const data = demo(2026)
  const warnings = []
  assert.deepEqual(await personalize(data, {}, { VIBE_AI_MODEL: 'demo', VIBE_AI_BASE_URL: url }), {})
  for (const base of [undefined, 'http://example.org', url + '/redirect', url + '/bad']) {
    assert.deepEqual(
      await personalize(data, { ai: true }, { VIBE_AI_MODEL: 'demo', VIBE_AI_BASE_URL: base }, (s) =>
        warnings.push(s),
      ),
      {},
    )
  }
  assert.equal(calls, 2)
  assert.equal(warnings.length, 4)
})
test('local agent file imports and unknown CLI choices are rejected', async () => {
  const path = join(await temp(), 'captions.json')
  await writeFile(path, JSON.stringify(fixture))
  const result = await personalize(demo(2026), { lines: path }, {}, () => {})
  assert.deepEqual(result.lines, fixture)
  for (const opt of [
    ['--theme', 'alien'],
    ['--lang', 'unknown'],
    ['--ai', '--lines', path],
  ]) {
    assert.throws(
      () => execFileSync(process.execPath, ['bin/vibe-awards.js', '--demo', ...opt], { stdio: 'pipe' }),
      { status: 1 },
    )
  }
})
