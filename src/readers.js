import { createReadStream } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { join, basename, dirname, resolve } from 'node:path'
import { homedir } from 'node:os'
import { createZstdDecompress } from 'node:zlib'
import { pipeline } from 'node:stream/promises'

export const agents = ['codex', 'claude', 'workbuddy', 'cursor', 'antigravity']
export function locations(home = homedir()) {
  const codex = process.env.CODEX_HOME || join(home, '.codex')
  const app =
    process.platform === 'darwin'
      ? join(home, 'Library', 'Application Support')
      : process.platform === 'win32'
        ? process.env.APPDATA || join(home, 'AppData', 'Roaming')
        : process.env.XDG_CONFIG_HOME || join(home, '.config')
  return {
    codex: [join(codex, 'sessions'), join(codex, 'archived_sessions')],
    claude: [join(process.env.CLAUDE_CONFIG_DIR || join(home, '.claude'), 'projects')],
    workbuddy: [join(home, '.workbuddy', 'projects')],
    antigravity: ['antigravity', 'antigravity-cli', 'antigravity-ide'].map((name) =>
      join(home, '.gemini', name, 'brain'),
    ),
    cursor: [
      join(home, '.cursor', 'projects'),
      join(app, 'Cursor', 'User', 'globalStorage', 'state.vscdb'),
    ],
  }
}
export function selection({ source, input, demo, year: requested }) {
  const year = Number(requested ?? new Date().getFullYear())
  if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new Error('Expected --year YYYY')
  if (demo && (source !== undefined || input !== undefined))
    throw new Error('--demo cannot read local sources')
  const selected =
    source === undefined
      ? agents
      : [
          ...new Set(
            source.split(',').map((s) =>
              s
                .trim()
                .toLowerCase()
                .replace(/^claude[- ]?code$/, 'claude'),
            ),
          ),
        ]
  if (selected.some((id) => !agents.includes(id)))
    throw new Error('Unknown source. Choose ' + agents.join(', '))
  const paths = locations()
  if (input !== undefined) {
    if (selected.length !== 1 || !input) throw new Error('--input requires one --source and a path')
    paths[selected[0]] = [resolve(input)]
  }
  return { year, selected, paths }
}

async function* walk(path, report, depth = 0) {
  let info
  try {
    info = await stat(path)
  } catch (e) {
    if (e.code !== 'ENOENT') report.errors++
    return
  }
  if (info.isFile()) {
    yield path
    return
  }
  if (!info.isDirectory() || depth > 8) return
  let children
  try {
    children = await readdir(path, { withFileTypes: true })
  } catch {
    report.errors++
    return
  }
  for (const entry of children) {
    const file = join(path, entry.name)
    if (
      entry.isDirectory() &&
      !['subagents', 'node_modules', '.git', 'tool-results'].includes(entry.name)
    )
      yield* walk(file, report, depth + 1)
    else if (
      entry.isFile() &&
      !entry.name.startsWith('agent-') &&
      (/\.jsonl(?:\.zst)?$/.test(file) || (file.includes('agent-transcripts') && file.endsWith('.txt')))
    )
      yield file
  }
}

const MAX_LINE = 64 * 1024 * 1024
// Skip large tool outputs without parsing them. Bound the unfinished line buffer.
async function* lines(file, report) {
  const input = createReadStream(file, { highWaterMark: 256 * 1024 })
  const stream = file.endsWith('.zst') ? createZstdDecompress({ chunkSize: 256 * 1024 }) : input
  const done = stream !== input ? pipeline(input, stream).catch((error) => error) : null
  let pieces = [],
    size = 0
  for await (const chunk of stream) {
    let start = 0
    while (start < chunk.length) {
      const end = chunk.indexOf(10, start)
      const part = chunk.subarray(start, end < 0 ? chunk.length : end)
      size += part.length
      if (size <= MAX_LINE) pieces.push(part)
      if (end === -1) break
      if (size > MAX_LINE) report.oversized++
      else if (size) yield pieces.length === 1 ? part : Buffer.concat(pieces)
      start = end + 1
      pieces = []
      size = 0
    }
  }
  const err = await done
  if (err) throw err
  if (size > MAX_LINE) report.oversized++
  else if (size) yield Buffer.concat(pieces)
}
function text(value) {
  if (typeof value === 'string') return value
  if (!Array.isArray(value)) return ''
  return value
    .filter((x) => ['text', 'input_text', 'inputText'].includes(x?.type) && typeof x.text === 'string')
    .map((x) => x.text)
    .join(' ')
}
function clean(value) {
  const raw = text(value).trim()
  const query = raw.match(/<user_query>([\s\S]*?)<\/user_query>/i)
  const line = (query ? query[1] : raw).trim()
  if (
    /^(?:# AGENTS\.md instructions|<environment_context>|<INSTRUCTIONS>|<permissions instructions>|<system-reminder>|<local-command-|<command-name>|<subagent_notification>|This session is being continued|##\s*Automation:|<turn_aborted>)/i.test(
      line,
    )
  )
    return ''
  return line
}
function millis(value) {
  if (typeof value === 'number') return value < 1e11 ? value * 1000 : value
  if (typeof value === 'string' && /^\d{10,13}$/.test(value)) return millis(Number(value))
  return Date.parse(value)
}
async function transcript(file, agent, report, { dialogue, match }) {
  let id = basename(file).replace(/\.(jsonl|txt)(\.zst)?$/, '')
  if (agent === 'antigravity') {
    const folder = dirname(file)
    const root =
      basename(folder) === 'logs' && basename(dirname(folder)) === '.system_generated'
        ? dirname(dirname(folder))
        : folder
    id = basename(root)
  }
  const groups = [[], [], []]
  const replies = [],
    legacy = [],
    completed = []
  let buffer = null,
    bufferRole,
    position = 0,
    project
  function reply(body, time, key, group = replies) {
    if (!dialogue) return
    const value = Array.isArray(body)
      ? body
          .filter(
            (x) => ['text', 'output_text', 'outputText'].includes(x?.type) && typeof x.text === 'string',
          )
          .map((x) => x.text)
          .join(' ')
      : body
    if (typeof value !== 'string' || !value.trim() || /^\s*\[(?:Tool|Thinking)\b/i.test(value)) return
    group.push({ role: 'assistant', text: value.trim(), time: millis(time), key, position })
  }
  function result(status, time, key) {
    if (dialogue) replies.push({ role: 'result', text: status, time: millis(time), key, position })
  }
  function flush() {
    if (!buffer) return
    if (bufferRole === 'user') add(buffer.join('\n'))
    else reply(buffer.join('\n').split(/\n\s*\[(?:Tool|Thinking)\b/i)[0])
  }
  function add(body, time, key, rank = 0) {
    const value = clean(body)
    if (value) groups[rank].push({ text: value, time: millis(time), key, position })
  }
  for await (const line of lines(file, report)) {
    position++
    if (agent === 'cursor' && file.endsWith('.txt')) {
      const val = line.toString().trimEnd()
      if (/^(user|assistant):\s*$/i.test(val)) {
        flush()
        bufferRole = val.split(':')[0].toLowerCase()
        buffer = bufferRole === 'user' || dialogue ? [] : null
      } else if (buffer) buffer.push(val)
      continue
    }
    const head = line.toString('utf8', 0, 768)
    if (
      agent === 'codex' &&
      !/session_meta|user_message|UserMessage|"role"\s*:\s*"user"/.test(head) &&
      (!dialogue ||
        !/agent_message|AgentMessage|exec_command_end|"role"\s*:\s*"assistant"/.test(head)) &&
      line.length > 768
    )
      continue
    let a
    try {
      a = JSON.parse(line.toString())
    } catch {
      report.malformed++
      continue
    }
    if (!a || typeof a !== 'object') continue
    const p = a.payload,
      t = a.timestamp ?? a.createdAt
    if (agent === 'codex') {
      if (a.type === 'session_meta' && p) {
        if (
          p.source?.subagent ||
          p.thread_source === 'subagent' ||
          p.thread_source === 'automation' ||
          p.source === 'subagent'
        )
          return
        id = p.id || p.session_id || id
        if (match && !match(id)) return
        project = p.cwd
      }
      if (a.type === 'event_msg' && p?.type === 'item_completed' && p.item?.type === 'UserMessage')
        add(p.item.content, t, p.item.id)
      if (a.type === 'event_msg' && p?.type === 'user_message') add(p.message, t, p.id, 1)
      if (a.type === 'response_item' && p?.type === 'message' && p.role === 'user')
        add(p.content, t, p.id, 2)
      if (dialogue && p && (!p.channel || p.channel === 'final')) {
        if (
          a.type === 'response_item' &&
          p.type === 'message' &&
          p.role === 'assistant' &&
          (!p.phase || p.phase === 'final_answer')
        )
          reply(p.content, t, p.id)
        if (
          a.type === 'event_msg' &&
          p.type === 'item_completed' &&
          p.item?.type === 'AgentMessage' &&
          (!p.item.phase || p.item.phase === 'final_answer')
        )
          reply(p.item.content, t, p.item.id, completed)
        if (
          a.type === 'event_msg' &&
          p.type === 'agent_message' &&
          (!p.phase || p.phase === 'final_answer')
        )
          reply(p.message, t, p.id, legacy)
        if (a.type === 'event_msg' && p.type === 'exec_command_end' && Number.isInteger(p.exit_code))
          result('exit ' + p.exit_code, t, p.call_id)
      }
    } else if (agent === 'antigravity') {
      if (
        !a.is_subagent &&
        !a.parent_conversation_id &&
        a.type === 'PLANNER_RESPONSE' &&
        a.source === 'MODEL'
      ) {
        reply(a.content, a.created_at ?? t, a.step_index ?? a.id)
      }
      if (
        a.type !== 'USER_INPUT' ||
        (a.source && a.source !== 'USER_EXPLICIT') ||
        a.is_subagent ||
        a.parent_conversation_id
      )
        continue
      const body =
        typeof a.content === 'string'
          ? (a.content.match(/<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i)?.[1] ?? a.content)
          : a.content
      add(body, a.created_at ?? t, a.step_index == null ? a.id : 'step:' + a.step_index)
    } else if (agent === 'cursor') {
      if (a.isSynthetic || a.isSubagent) continue
      if (a.role === 'assistant') reply(a.message?.content ?? a.content, t, a.id)
      if (a.role === 'user') add(a.message?.content ?? a.content, t, a.id)
    } else {
      if (a.isSidechain || a.isMeta || a.isCompactSummary || a.isAutoGenerated) continue
      if (a.type === 'assistant' && a.message?.role === 'assistant')
        reply(a.message.content, t, a.uuid || a.id)
      if (agent === 'workbuddy' && a.type === 'message' && a.role === 'assistant')
        reply(a.content, t, a.uuid || a.id)
      if (dialogue && a.type === 'user' && Array.isArray(a.message?.content))
        for (const part of a.message.content)
          if (part?.type === 'tool_result' && typeof part.is_error === 'boolean')
            result(part.is_error ? 'tool error' : 'tool ok', t, part.tool_use_id)
      if (
        (a.type === 'user' && a.message?.role === 'user') ||
        (agent === 'workbuddy' && a.type === 'message' && a.role === 'user')
      ) {
        id = a.sessionId || id
        project ??= a.cwd
        add(a.message?.content ?? a.content, t, a.uuid || a.id)
      }
    }
  }
  flush()
  const messages = groups.find((g) => g.length)
  if (!messages) return
  if (dialogue) {
    const extra = replies.some((m) => m.role === 'assistant')
      ? []
      : completed.length
        ? completed
        : legacy
    for (const m of extra) messages.push(m)
    for (const m of replies) messages.push(m)
    messages.sort((a, b) => a.position - b.position)
  }
  return { id, messages, project }
}

// Cursor stores one JSON blob per bubble. Prefer a dated bubble over its undated transcript.
async function cursorDatabase(file, { dialogue, match }) {
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(file, { readOnly: true })
  try {
    const sessions = new Map(),
      children = new Set()
    const query = db.prepare(
      "SELECT key,value FROM cursorDiskKV WHERE key GLOB 'composerData:*' OR key GLOB 'bubbleId:*'",
    )
    for (const { key, value } of query.iterate()) {
      let a
      try {
        a = JSON.parse(typeof value === 'string' ? value : Buffer.from(value).toString())
      } catch {
        continue
      }
      if (!a) continue
      const [kind, id, bubble] = key.split(':')
      if (!id) continue
      if (!sessions.has(id)) sessions.set(id, { id, messages: [] })
      const session = sessions.get(id)
      if (kind === 'composerData') {
        session.start = millis(a.createdAt)
        if (a.parentComposerId || a.isSubagent) children.add(id)
        for (const child of a.subagentComposerIds || []) children.add(child)
      } else if (
        (a.type === 1 || (dialogue && a.type === 2)) &&
        !a.isAgenticBackgroundComposer &&
        !a.isSynthetic &&
        (!match || match(id))
      ) {
        const body = clean(a.text)
        if (body)
          session.messages.push({
            text: body,
            time: millis(a.createdAt),
            key: bubble,
            role: a.type === 2 ? 'assistant' : 'user',
          })
      }
    }
    const kept = [...sessions.values()].filter(
      (s) => !children.has(s.id) && s.messages.some((m) => m.role === 'user'),
    )
    for (const s of kept) {
      // The SQLite iterator is keyed by bubble ID, which doesn't imply chronology.
      // Use the same ordering with and without assistant messages.
      if (s.messages.some((m) => Number.isFinite(m.time))) {
        const when = (m) =>
          Number.isFinite(m.time) ? m.time : Number.isFinite(s.start) ? s.start : Infinity
        s.messages.sort((a, b) => when(a) - when(b))
      }
    }
    return kept
  } finally {
    db.close()
  }
}

// Database dates take precedence. Keep replies attached to their own turn, even
// when the text transcript has an extra prompt at the end or repeats a prompt.
function mergeCursor(database, transcript) {
  const turns = (messages) => {
    const rows = []
    for (const message of messages) {
      if (!message.role || message.role === 'user') rows.push([message])
      else rows.at(-1)?.push(message)
    }
    return rows
  }
  const db = turns(database),
    log = turns(transcript)
  const buckets = new Map()
  for (const turn of db) {
    const text = turn[0].text
    if (!buckets.has(text)) buckets.set(text, [])
    buckets.get(text).push(turn)
  }
  const ordered = log.map((turn) => {
    const row = buckets.get(turn[0].text)?.shift()
    if (!row) return turn
    if (turn.length > row.length) {
      row.length = 1
      for (const message of turn.slice(1)) row.push(message)
    }
    return row
  })
  // If timestamps are unavailable, use transcript order for an exact match.
  if (db.length === log.length && buckets.size && [...buckets.values()].every((queue) => !queue.length))
    return ordered.flat()
  return (db.length >= log.length ? db : ordered).flat()
}

// Both logs describe the same conversation. Prefer the full copy, then fall back
// to the ordinary log if the full file is empty or unreadable.
async function* antigravityFiles(files) {
  const ordinary = []
  for await (const file of files) {
    if (basename(file) === 'transcript_full.jsonl') yield file
    else if (basename(file) === 'transcript.jsonl') ordinary.push(file)
  }
  yield* ordinary
}

export async function discover(agent, paths) {
  const report = { files: 0, errors: 0 }
  for (const path of paths)
    for await (const file of walk(path, report)) {
      if (agent !== 'antigravity' || /^transcript(_full)?\.jsonl$/.test(basename(file))) report.files++
    }
  return report
}

export async function readSource(agent, paths, accept, options = {}) {
  const report = {
    files: 0,
    errors: 0,
    malformed: 0,
    oversized: 0,
    duplicates: 0,
    estimated: 0,
    sessions: 0,
    messages: 0,
  }
  const seen = new Set(),
    cursorSessions = new Map()
  function deliver(session, mtime) {
    const { id, messages, start } = session
    if (options.match && !options.match(id)) return
    if (seen.has(id)) {
      report.duplicates++
      return
    }
    seen.add(id)
    const keys = new Set()
    let included = false
    for (const m of messages) {
      const role = m.role ?? 'user'
      const key = m.key == null ? null : role + ':' + m.key
      if (key && keys.has(key)) {
        report.duplicates++
        continue
      }
      if (key) keys.add(key)
      const estimated = !Number.isFinite(m.time)
      const time = estimated ? (Number.isFinite(start) ? start : mtime) : m.time
      if (!Number.isFinite(time)) {
        report.malformed++
        continue
      }
      if (
        accept({ agent, id, text: m.text, time, estimated, role, project: session.project }) &&
        role === 'user'
      ) {
        report.messages++
        if (estimated) report.estimated++
        included = true
      }
    }
    if (included) report.sessions++
  }
  for (const path of paths) {
    const files = walk(path, report)
    for await (const file of agent === 'antigravity' ? antigravityFiles(files) : files) {
      report.files++
      try {
        if (agent === 'cursor' && /\.(vscdb|sqlite|db)$/.test(file)) {
          for (const s of await cursorDatabase(file, options)) {
            const transcript = cursorSessions.get(s.id)
            if (transcript) {
              report.duplicates++
              s.messages = mergeCursor(s.messages, transcript.messages)
              s.mtime = transcript.mtime
            }
            cursorSessions.set(s.id, s)
          }
          continue
        }
        const s = await transcript(file, agent, report, options)
        if (!s) continue
        if (agent === 'cursor') {
          s.mtime = (await stat(file)).mtimeMs
          const old = cursorSessions.get(s.id)
          const prompts = (row) => row.messages.filter((m) => !m.role || m.role === 'user').length
          if (!old || prompts(old) < prompts(s)) cursorSessions.set(s.id, s)
        } else deliver(s)
      } catch {
        report.errors++
      }
    }
  }
  for (const s of cursorSessions.values()) {
    deliver(s, s.mtime)
  }
  return report
}
