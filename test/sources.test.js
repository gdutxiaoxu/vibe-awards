import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, writeFile, readFile, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { zstdCompressSync } from 'node:zlib'
import { DatabaseSync } from 'node:sqlite'
import { analyze, demo } from '../src/awards.js'
import { pageHTML } from '../src/render.js'
import { installSkill } from '../src/skill.js'

const timestamp = '2026-07-01T13:00:00Z'
const fresh = () => mkdtemp(join(tmpdir(), 'vibe-test-'))
const jsonl = (rows) => rows.map((r) => JSON.stringify({ timestamp, ...r })).join('\n')
const user = (text) => ({ role: 'user', content: [{ type: 'text', text }] })
const codex = (id, text) => ({
  type: 'event_msg',
  payload: { type: 'item_completed', item: { type: 'UserMessage', id, content: user(text).content } },
})
const wrapped = '<user_query>帮忙提交一下</user_query>'
const run = (agent, dir) => analyze({ selected: [agent], year: 2026, paths: { [agent]: [dir] } })

test('four formats, zstd, per-agent sessions, sidechains, synthetic content and privacy', async () => {
  const dir = await fresh(),
    paths = {}
  async function add(agent, file, rows) {
    const target = join(dir, file)
    const content = jsonl(rows)
    await writeFile(target, file.endsWith('zst') ? zstdCompressSync(content) : content)
    ;(paths[agent] ??= []).push(target)
  }
  const rows = [
    { type: 'session_meta', payload: { id: 'same' } },
    codex('a', '帮忙提交一下。'),
    codex('a', '帮忙提交一下。'),
    codex('b', 'TEST PRIVATE-NOTE-42 </script><img>'),
    { ...codex('c', 'hello'), timestamp: '2025-12-23T00:00:00Z' },
    { type: 'response_item', payload: { type: 'message', ...user('duplicate') } },
    { type: 'event_msg', payload: { type: 'user_message', message: 'echo' } },
  ]
  await add('codex', 'one.jsonl.zst', rows)
  await add('codex', 'copy.jsonl', rows)
  await add('codex', 'child.jsonl.zst', [
    { type: 'session_meta', payload: { source: { subagent: {} } } },
    codex('a', 'hidden'),
  ])
  await add('claude', 'two.jsonl', [
    { sessionId: 'same', type: 'user', message: user('帮忙提交一下') },
    { type: 'user', isSidechain: true, message: user('hidden') },
    {
      type: 'user',
      message: { role: 'user', content: [{ type: 'tool_result', content: 'not a prompt' }] },
    },
    { type: 'user', isMeta: true, message: user('hidden') },
  ])
  await add('workbuddy', 'three.jsonl', [
    { type: 'message', ...user(wrapped), timestamp: Date.parse(timestamp) },
    { type: 'message', role: 'assistant', content: 'hidden' },
  ])
  await add('cursor', 'four.jsonl', [{ role: 'user', message: user(wrapped) }])
  const report = await analyze({ year: 2026, paths })
  assert.equal(report.sessions, 4)
  assert.equal(report.messages, 5)
  assert.equal(report.sources.codex.duplicates, 2)
  assert.equal(report.awards[0].value, 4)
  assert.ok(report.choices.includes('帮忙提交一下'))
  assert.equal(report.awards.find((a) => a.id === 'test').value, 1)
  assert.doesNotMatch(JSON.stringify(report) + (await pageHTML(report)), /PRIVATE-NOTE-42/)
})
test('legacy Codex rows, damaged inputs and no fabricated catchphrase', async () => {
  const dir = await fresh()
  await writeFile(
    join(dir, 'a.jsonl'),
    'broken\n' + jsonl([{ type: 'event_msg', payload: { type: 'user_message', message: 'hello' } }]),
  )
  await writeFile(
    join(dir, 'b.jsonl'),
    jsonl([{ type: 'response_item', payload: { type: 'message', ...user('test') } }]),
  )
  await writeFile(join(dir, 'c.jsonl.zst'), 'invalid')
  const report = await run('codex', dir)
  assert.equal(report.messages, 2)
  assert.equal(report.sources.codex.malformed, 1)
  assert.equal(report.sources.codex.errors, 1)
  assert.equal(report.choices.length, 0)
  assert.equal(report.awards[0].id, 'sessions')
})
test('Cursor SQLite bubbles take precedence over duplicate transcript, with dates marked', async () => {
  const dir = await fresh(),
    file = join(dir, 'state.vscdb')
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE cursorDiskKV (key TEXT PRIMARY KEY,value TEXT)')
  const put = db.prepare('INSERT INTO cursorDiskKV VALUES (?,?)')
  put.run('composerData:c', JSON.stringify({ createdAt: Date.parse(timestamp) }))
  put.run('bubbleId:c:a', JSON.stringify({ type: 1, text: 'hello' }))
  put.run('bubbleId:c:b', JSON.stringify({ type: 2, text: 'ignored' }))
  db.close()
  const tr = join(dir, 'c.jsonl')
  await writeFile(tr, jsonl([{ role: 'user', message: user('hello') }]))
  const result = await analyze({ selected: ['cursor'], year: 2026, paths: { cursor: [tr, file] } })
  assert.equal(result.messages, 1)
  assert.equal(result.sources.cursor.estimated, 1)
  assert.equal(result.dated, 0)
})
test('old Cursor text and estimated dates, no assistant messages', async () => {
  const dir = await fresh(),
    file = join(dir, 'agent-transcripts')
  await mkdir(file)
  await writeFile(join(file, 'old.txt'), 'user:\n' + wrapped + '\nassistant:\ntest\nuser:\n' + wrapped)
  const result = await analyze({
    selected: ['cursor'],
    year: new Date().getFullYear(),
    paths: { cursor: [dir] },
  })
  assert.equal(result.messages, 2)
  assert.equal(result.sources.cursor.estimated, 2)
  assert.equal(result.awards[0].value, 2)
})
test('demo contains enough awards and does not load private sources', () => {
  const data = demo(2026)
  assert.equal(data.awards[0].value, 486)
  assert.equal(data.awards.length, 8)
  assert.deepEqual(data.sources, {})
})
test('Skill installs for each target without replacing a directory', async () => {
  const home = await fresh()
  for (const a of ['claude', 'codex', 'workbuddy', 'cursor', 'antigravity']) {
    const dir = await installSkill(a, home)
    assert.match(await readFile(join(dir, 'SKILL.md'), 'utf8'), /name: vibe-awards/)
    assert.match(await readFile(join(dir, 'agents', 'openai.yaml'), 'utf8'), /Vibe Awards/)
    await writeFile(join(dir, 'SKILL.md'), 'local edit')
    await assert.rejects(installSkill(a, home), { code: 'EEXIST' })
    assert.equal(await readFile(join(dir, 'SKILL.md'), 'utf8'), 'local edit')
  }
})
