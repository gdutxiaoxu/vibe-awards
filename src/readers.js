import { createReadStream } from 'node:fs'
import { readdir, stat } from 'node:fs/promises'
import { join, basename, dirname } from 'node:path'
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
async function transcript(file, agent, report) {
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
  let buffer = null
  function add(body, time, key, rank = 0) {
    const value = clean(body)
    if (value) groups[rank].push({ text: value, time: millis(time), key })
  }
  for await (const line of lines(file, report)) {
    if (file.endsWith('.txt')) {
      const val = line.toString().trimEnd()
      if (/^(user|assistant):\s*$/i.test(val)) {
        if (buffer) add(buffer.join('\n'))
        buffer = /^user:/i.test(val) ? [] : null
      } else if (buffer) buffer.push(val)
      continue
    }
    const head = line.toString('utf8', 0, 768)
    if (
      agent === 'codex' &&
      !/session_meta|user_message|UserMessage|"role"\s*:\s*"user"/.test(head) &&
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
      }
      if (a.type === 'event_msg' && p?.type === 'item_completed' && p.item?.type === 'UserMessage')
        add(p.item.content, t, p.item.id)
      if (a.type === 'event_msg' && p?.type === 'user_message') add(p.message, t, p.id, 1)
      if (a.type === 'response_item' && p?.type === 'message' && p.role === 'user')
        add(p.content, t, p.id, 2)
    } else if (agent === 'antigravity') {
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
      if (a.role === 'user') add(a.message?.content ?? a.content, t, a.id)
    } else {
      if (a.isSidechain || a.isMeta || a.isCompactSummary || a.isAutoGenerated) continue
      if (
        (a.type === 'user' && a.message?.role === 'user') ||
        (agent === 'workbuddy' && a.type === 'message' && a.role === 'user')
      ) {
        id = a.sessionId || id
        add(a.message?.content ?? a.content, t, a.uuid || a.id)
      }
    }
  }
  if (buffer) add(buffer.join('\n'))
  const messages = groups.find((g) => g.length)
  if (messages) return { id, messages }
}

// Cursor stores one JSON blob per bubble. Prefer a dated bubble over its undated transcript.
async function cursorDatabase(file) {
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
      } else if (a.type === 1 && !a.isAgenticBackgroundComposer && !a.isSynthetic) {
        const body = clean(a.text)
        if (body) session.messages.push({ text: body, time: millis(a.createdAt), key: bubble })
      }
    }
    return [...sessions.values()].filter((s) => !children.has(s.id) && s.messages.length)
  } finally {
    db.close()
  }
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

export async function readSource(agent, paths, accept) {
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
    if (seen.has(id)) {
      report.duplicates++
      return
    }
    seen.add(id)
    const keys = new Set()
    let included = false
    for (const m of messages) {
      if (m.key && keys.has(m.key)) {
        report.duplicates++
        continue
      }
      if (m.key) keys.add(m.key)
      const estimated = !Number.isFinite(m.time)
      const time = estimated ? (Number.isFinite(start) ? start : mtime) : m.time
      if (!Number.isFinite(time)) {
        report.malformed++
        continue
      }
      if (accept({ agent, id, text: m.text, time, estimated })) {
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
          for (const s of await cursorDatabase(file)) {
            const transcript = cursorSessions.get(s.id)
            if (transcript) {
              report.duplicates++
              // Some databases contain only a prefix of the corresponding transcript.
              const counts = new Map()
              for (const m of s.messages) counts.set(m.text, (counts.get(m.text) || 0) + 1)
              for (const m of transcript.messages) {
                const n = counts.get(m.text) || 0
                if (n > 0) counts.set(m.text, n - 1)
                else if (s.messages.length < transcript.messages.length) s.messages.push(m)
              }
              s.mtime = transcript.mtime
            }
            cursorSessions.set(s.id, s)
          }
          continue
        }
        const s = await transcript(file, agent, report)
        if (!s) continue
        if (agent === 'cursor') {
          s.mtime = (await stat(file)).mtimeMs
          const old = cursorSessions.get(s.id)
          if (!old || old.messages.length < s.messages.length) cursorSessions.set(s.id, s)
        } else deliver(s)
      } catch {
        report.errors++
      }
    }
  }
  for (const s of cursorSessions.values()) deliver(s, s.mtime)
  return report
}
