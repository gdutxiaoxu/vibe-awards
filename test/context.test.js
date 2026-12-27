import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, writeFile, mkdir, readFile, readdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { zstdCompressSync } from 'node:zlib'
import { DatabaseSync } from 'node:sqlite'
import { options } from '../src/context/cli.js'
import { query } from '../src/context/query.js'
import { readSource } from '../src/readers.js'
import { installSkill } from '../src/skill.js'
import { mask } from '../src/context/privacy.js'

const cwd = () => mkdtemp(join(tmpdir(), 'va-context-'))
const run = async (command, ...args) => {
  const opts = options(command, args)
  return query(command, opts.arg, opts)
}
const cli = (args, cwd) =>
  execFileSync(process.execPath, [resolve('bin/vibe-awards.js'), ...args], {
    cwd,
    encoding: 'utf8',
    stdio: 'pipe',
  })
const timestamp = '2026-06-10T12:14:00'
const transcript = async (file, rows) => {
  const data = rows.map((row) => JSON.stringify({ timestamp, ...row })).join('\n')
  await writeFile(file, file.endsWith('.zst') ? zstdCompressSync(data) : data)
}
const scope = (agent, file) => ['--year', '2026', '--source', agent, '--input', file]

test('demo queries page, narrow by project and dates, and produce no output files', async () => {
  const root = await cwd()
  const demo = ['--demo', '--year', '2026']
  const stats = JSON.parse(cli(['stats', ...demo], root))
  assert.equal(stats.sessions, 4)
  assert.equal(stats.messages, 9)
  const a = await run('sample', ...demo, '--limit', '2')
  const b = await run('sample', ...demo, '--offset', String(a.nextOffset))
  assert.deepEqual(
    [...a.results, ...b.results].map((r) => r.date.slice(5, 7)),
    ['01', '04', '07', '10'],
  )
  assert.equal(b.nextOffset, null)
  const hit = await run('search', '先别改代码', ...demo)
  assert.equal(hit.total, 2)
  const { id, turn, project } = hit.results[0]
  const excerpt = await run('context', id, ...demo, '--around', String(turn), '--radius', '0')
  assert.deepEqual(
    excerpt.results.map((r) => r.role),
    ['user', 'result', 'assistant'],
  )
  assert.match(cli(['context', id, ...demo, '--format', 'markdown'], root), /    先别改代码/)
  const scoped = await run(
    'sessions',
    ...demo,
    '--project',
    project,
    '--from',
    '2026-04-10',
    '--to',
    '2026-04-10',
  )
  assert.equal(scoped.results[0].id, id)
  assert.equal(scoped.total, 1)
  assert.deepEqual(await readdir(root), [])
})

test('Codex compressed transcript preserves turn order, suppresses echoes and never exports tool text or reasoning', async () => {
  const root = await cwd()
  const file = join(root, 'secret-filename.jsonl.zst')
  const base = scope('codex', file)
  const event = (payload) => ({ type: 'event_msg', payload })
  const response = (payload) => ({ type: 'response_item', payload })
  const user = (id, text) =>
    event({
      type: 'item_completed',
      item: { type: 'UserMessage', id, content: [{ type: 'inputText', text }] },
    })
  await transcript(file, [
    { type: 'session_meta', payload: { id: 'secret-session-id', cwd: '/Users/private/project-name' } },
    user('1', 'one'),
    user('1', 'one'),
    event({ type: 'user_message', message: 'HIDDEN echo' }),
    response({ type: 'message', role: 'user', content: 'HIDDEN duplicate' }),
    response({ type: 'message', role: 'developer', content: 'HIDDEN instructions' }),
    response({ type: 'reasoning', content: 'HIDDEN reasoning' }),
    response({ type: 'message', role: 'assistant', phase: 'commentary', content: 'HIDDEN work' }),
    response({ type: 'function_call_output', output: 'HIDDEN tool' }),
    event({ type: 'exec_command_end', exit_code: 1, stdout: 'HIDDEN output' }),
    event({ type: 'agent_message', message: 'HIDDEN duplicate answer' }),
    response({
      type: 'message',
      phase: 'final_answer',
      role: 'assistant',
      content: [{ type: 'output_text', text: 'Answer' }],
    }),
    user('2', 'a'.repeat(60) + ' FIND ME ' + 'b'.repeat(60)),
  ])
  const sessions = await run('sessions', ...base)
  assert.equal(sessions.results[0].messages, 2)
  assert.match(sessions.results[0].project, /^p_[a-f0-9]{16}$/)
  assert.doesNotMatch(JSON.stringify(sessions), /FIND|one|secret|Users|project-name/)
  const hit = await run('search', 'find me', ...base, '--chars', '20')
  assert.equal(hit.total, 1)
  assert.match(hit.results[0].text, /FIND ME/)
  assert.equal(hit.results[0].truncated, true)
  const result = await run('context', hit.results[0].id, ...base)
  assert.deepEqual(
    result.results.map((r) => [r.turn, r.role]),
    [
      [1, 'user'],
      [1, 'result'],
      [1, 'assistant'],
      [2, 'user'],
    ],
  )
  assert.equal(result.results[1].text, 'exit 1')
  assert.equal(result.results[2].text, 'Answer')
  assert.doesNotMatch(JSON.stringify(result), /HIDDEN|secret-session-id|secret-filename|project-name/)
  assert.equal((await run('search', 'answer', ...base)).total, 0)
  assert.equal((await run('search', 'answer', ...base, '--role', 'assistant')).total, 1)
})

test('Claude, WorkBuddy, Cursor, Antigravity include only explicit dialogue and status, never hidden data', async () => {
  const root = await cwd()
  const claude = [
    { type: 'user', message: { role: 'user', content: 'first' } },
    { type: 'assistant', isSidechain: true, message: { role: 'assistant', content: 'HIDDEN' } },
    {
      type: 'user',
      message: { role: 'user', content: [{ type: 'tool_result', is_error: false, content: 'HIDDEN' }] },
    },
    {
      type: 'assistant',
      message: {
        role: 'assistant',
        content: [
          { type: 'thinking', text: 'HIDDEN' },
          { type: 'text', text: 'reply' },
        ],
      },
    },
  ]
  for (const [agent, rows] of Object.entries({
    claude,
    workbuddy: [
      { type: 'message', role: 'user', content: 'first' },
      { type: 'message', role: 'assistant', content: 'reply' },
    ],
    cursor: [
      { role: 'user', content: '<user_query>first</user_query>' },
      { role: 'assistant', content: 'reply' },
    ],
    antigravity: [
      { type: 'USER_INPUT', content: '<USER_REQUEST>first</USER_REQUEST>' },
      { type: 'PLANNER_RESPONSE', source: 'MODEL', content: 'reply' },
      { type: 'PLANNER_RESPONSE', source: 'MODEL', is_subagent: true, content: 'HIDDEN' },
    ],
  })) {
    const folder = join(root, agent)
    await mkdir(folder)
    await transcript(join(folder, 'transcript.jsonl'), rows)
    const base = scope(agent, folder)
    const r = await run('sessions', ...base)
    assert.equal(r.results[0].messages, 1)
    const dialogue = await run('context', r.results[0].id, ...base)
    assert.deepEqual(
      dialogue.results.map((a) => a.text),
      agent === 'claude' ? ['first', 'tool ok', 'reply'] : ['first', 'reply'],
    )
  }
})
test('Cursor database read-only query and text transcript preserve order and estimates', async () => {
  const root = await cwd()
  const file = join(root, 'state.vscdb')
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE cursorDiskKV(key TEXT PRIMARY KEY,value TEXT)')
  const put = db.prepare('INSERT INTO cursorDiskKV VALUES (?,?)')
  put.run('composerData:x', JSON.stringify({ createdAt: timestamp }))
  put.run('bubbleId:x:z', JSON.stringify({ type: 1, text: 'first', createdAt: timestamp }))
  put.run('bubbleId:x:a', JSON.stringify({ type: 2, text: 'reply', createdAt: '2026-06-10T12:15:00' }))
  db.close()
  const base = scope('cursor', file)
  const r = await run('sessions', ...base)
  const c = await run('context', r.results[0].id, ...base)
  assert.deepEqual(
    c.results.map((a) => a.text),
    ['first', 'reply'],
  )
  const txt = join(root, 'old.txt')
  await writeFile(txt, 'user:\nfirst\nassistant:\nreply\n[Tool call] HIDDEN')
  const args = ['--source', 'cursor', '--input', txt]
  const rows = await run('sessions', ...args)
  const legacy = await run('context', rows.results[0].id, ...args)
  assert.deepEqual(
    legacy.results.map((a) => a.text),
    ['first', 'reply'],
  )
  assert.ok(legacy.results.every((a) => a.estimated))
})

test('mask credentials, code, contact data and paths before snippet selection', () => {
  const s = mask(
    'ok password="HIDDEN"\nAPI_KEY=HIDDEN\nBearer HIDDEN\nhttps://HIDDEN.com\nme@HIDDEN.org\n/Users/HIDDEN/project\nC:\\Users\\HIDDEN\\key\n13812345678\n```ts\nHIDDEN\n```\n<think>HIDDEN</think>\n\x1b[31mhello',
  )
  assert.doesNotMatch(s, /HIDDEN|13812345678|\x1b/)
  assert.match(s, /ok/)
  assert.match(s, /hello/)
})
test('invalid filters cannot silently broaden a query or request the AI endpoint', async () => {
  for (const args of [
    ['stats', '--demo', '--source', 'codex'],
    ['sample', '--limit', '0'],
    ['search', ' '],
    ['stats', '--ai'],
    ['search', 'hello', '--role', 'admin'],
    ['sessions', '--year', '2026', '--from', '2026-02-30'],
    ['context', '../../x'],
    ['sample', '--input', 'x'],
    ['search', 'q', '--format', 'xml'],
    ['sessions', '--offset', '-1'],
    ['discover', '--year', '2026'],
  ]) {
    await assert.rejects(run(...args))
  }
  await assert.rejects(run('context', 'demo_ffffffffffffffff', '--demo'), /not found/)
})

test('installed skill references and editable assets resolve without the source tree', async () => {
  const dest = await installSkill('codex', await cwd())
  const guide = await readFile(join(dest, 'SKILL.md'), 'utf8')
  const briefs = [...guide.matchAll(/\]\((references\/templates\/[^)]+\.md)\)/g)].map((m) => m[1])
  assert.equal(new Set(briefs).size, 8)
  assert.deepEqual(
    briefs.sort(),
    (await readdir(join(dest, 'references/templates')))
      .map((name) => 'references/templates/' + name)
      .sort(),
  )
  for (const file of ['SKILL.md', 'references/ideas.md']) {
    const md = await readFile(join(dest, file), 'utf8')
    const targets = [...md.matchAll(/\]\(([^)]+)\)/g)]
    assert.ok(targets.length >= 2)
    for (const [, target] of targets)
      assert.ok((await readFile(resolve(dest, file, '..', target))).length)
  }
})

test('Cursor dialogue follows repeated transcript turns, with identical user counts and indices', async () => {
  const root = await cwd()
  const file = join(root, 'state.vscdb')
  const log = join(root, 's.jsonl')
  const db = new DatabaseSync(file)
  db.exec('CREATE TABLE cursorDiskKV (key TEXT PRIMARY KEY, value TEXT)')
  const put = db.prepare('INSERT INTO cursorDiskKV VALUES (?,?)')
  put.run('composerData:s', JSON.stringify({ createdAt: timestamp }))
  put.run('bubbleId:s:first', JSON.stringify({ type: 1, text: 'again' }))
  put.run('bubbleId:s:second', JSON.stringify({ type: 1, text: 'again' }))
  db.close()
  await transcript(log, [
    { role: 'user', content: 'again' },
    { role: 'assistant', content: 'one' },
    { role: 'user', content: 'again' },
    { role: 'assistant', content: 'two' },
    { role: 'user', content: 'end' },
  ])
  for (const dialogue of [true, false]) {
    const rows = []
    const coverage = await readSource('cursor', [log, file], (m) => rows.push(m.text), { dialogue })
    assert.equal(coverage.messages, 3)
    assert.deepEqual(
      rows,
      dialogue ? ['again', 'one', 'again', 'two', 'end'] : ['again', 'again', 'end'],
    )
  }
})

test('older Codex responses and date filters recover exact turn numbers without widening scope', async () => {
  const file = join(await cwd(), 'session.jsonl')
  const event = (type, message, day) => ({
    type: 'event_msg',
    timestamp: '2026-05-' + day + 'T16:00:00',
    payload: { type, message },
  })
  await transcript(file, [
    event('user_message', 'first', '01'),
    event('agent_message', 'old answer', '01'),
    event('user_message', 'new request', '02'),
    event('agent_message', 'new answer', '02'),
  ])
  const base = [...scope('codex', file), '--from', '2026-05-02']
  const hit = await run('search', 'new answer', ...base, '--role', 'assistant')
  assert.equal(hit.results[0].turn, 2)
  const c = await run('context', hit.results[0].id, ...base, '--around', '2')
  assert.deepEqual(
    c.results.map((r) => r.text),
    ['new request', 'new answer'],
  )
  assert.equal(c.sources.codex.messages, 1)
})
