import { readFile } from 'node:fs/promises'

export function cleanLines(raw, report) {
  const result = {}
  for (const { id } of [...report.awards, ...(report.spotlights ?? [])]) {
    for (const lang of ['zh', 'en']) {
      const s = raw?.[id]?.[lang]
      if (typeof s !== 'string') continue
      const line = s.trim()
      if (!line || [...line].length > (lang === 'zh' ? 26 : 62)) continue
      if (/[\p{C}<>@#\d]|https?:|www\.|[\\/]/u.test(line)) continue
      if (
        lang === 'en'
          ? !/[a-z]/i.test(line) || /\p{Script=Han}/u.test(line)
          : !/\p{Script=Han}/u.test(line)
      )
        continue
      result[id] ??= {}
      result[id][lang] = line
    }
  }
  return result
}

async function requestLines(report, env) {
  const base = env.VIBE_AI_BASE_URL,
    model = env.VIBE_AI_MODEL
  if (!base || !model) throw new Error()
  const url = new URL(base)
  if (url.username || url.password || url.search || url.hash) throw new Error()
  if (
    url.protocol !== 'https:' &&
    !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
  )
    throw new Error()
  url.pathname = url.pathname.replace(/\/$/, '') + '/chat/completions'
  const headers = { 'Content-Type': 'application/json' }
  if (env.VIBE_AI_KEY) headers.Authorization = 'Bearer ' + env.VIBE_AI_KEY
  // Only the aggregate facts below are permitted on the wire.
  const facts = {
    sessions: report.sessions,
    messages: report.messages,
    awards: [...report.awards, ...(report.spotlights ?? [])].map(({ id, value, title, role }) => ({
      id,
      value,
      ...(role ? { role } : {}),
      ...(id === 'phrase' ? { phrase: title } : {}),
    })),
  }
  const instructions =
    'Write witty first-person award captions for a coding year in review. Use the contrast between awards to bring out this developer’s habits. Phrase is a fixed dictionary match. Topic values count chats mentioning the topic, never completed tasks. Night counts dates, messages counts prompts, moment is the busiest day by prompt count and persona is a playful top chat topic. Do not invent facts, names, percentages or accomplishments. No numbers, markup, links or hashtags. Each line should stand alone. Return only a JSON object keyed by the given award IDs, with zh (simplified Chinese, up to 26 characters) and en (natural English, up to 62 characters) for each. Example shape {"test":{"zh":"我把应该能跑当成了测试邀请。","en":"Should work is my cue to test."}}'
  const response = await fetch(url, {
    method: 'POST',
    headers,
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: JSON.stringify(facts) },
      ],
    }),
  })
  if (!response.ok) throw new Error()
  const result = await response.json()
  const body = result.choices[0].message.content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '')
  return JSON.parse(body)
}

export async function personalize(report, opts, env = process.env, warn = console.warn) {
  if (!opts.ai && !opts.lines) return {}
  let raw
  if (opts.lines) {
    try {
      raw = JSON.parse(await readFile(opts.lines, 'utf8'))
    } catch {
      throw new Error('Cannot read --lines. Expected a JSON file with bilingual captions.')
    }
  } else {
    try {
      raw = await requestLines(report, env)
    } catch {
      warn('AI captions unavailable. Check VIBE_AI_BASE_URL and VIBE_AI_MODEL. Using built-in captions.')
      return {}
    }
  }
  const lines = cleanLines(raw, report)
  const count = Object.values(lines).reduce((n, v) => n + Object.keys(v).length, 0)
  if (opts.lines && !count) throw new Error('No valid captions in --lines for these awards.')
  if (count < 2 * (report.awards.length + (report.spotlights?.length ?? 0)))
    warn('Using ' + count + ' custom captions. Missing or invalid translations use built-in captions.')
  return { lines, origin: opts.lines ? 'custom' : 'ai' }
}
