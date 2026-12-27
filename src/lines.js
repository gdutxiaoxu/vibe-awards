import { readFile } from 'node:fs/promises'
import { validText, cleanStory } from './story.js'
import { sample } from './sample.js'
export const styles = ['witty', 'warm', 'roast', 'friend', 'cinema', 'narrator']

export function cleanLines(raw, report) {
  const result = {}
  for (const { id } of [...report.awards, ...(report.spotlights ?? [])]) {
    for (const lang of ['zh', 'en']) {
      const line = validText(raw?.[id]?.[lang], lang, lang === 'zh' ? 26 : 62)
      if (!line) continue
      result[id] ??= {}
      result[id][lang] = line
    }
  }
  return result
}

async function requestLines(report, env, style = 'witty') {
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
    'Write witty first-person award captions for a coding year in review. Use the contrast between awards to bring out this developer’s habits. Phrase is a fixed dictionary match. Topic values count chats mentioning the topic, never completed tasks. Night counts dates, messages counts prompts, moment is the busiest day by prompt count and persona is a playful top chat topic. Do not invent facts, names, percentages or accomplishments. No numbers, markup, links or hashtags. Each line should stand alone. Return only a JSON object keyed by the given award IDs, with zh (simplified Chinese, up to 26 characters) and en (natural English, up to 62 characters) for each. Example shape {"test":{"zh":"我把应该能跑当成了测试邀请。","en":"Should work is my cue to test."}}' +
    ' Use the following voice: ' +
    style +
    ' (narrator means the AI telling the story, roast must be kind). Also include a story key with evidence (array of one or two supplied award IDs supporting the creative special prize) and zh and en objects. In each object write portrait (playful developer persona interpretation, max 52 Chinese or 140 English characters), summary (year story, 100 or 250), special (invent a short honorary prize title, 14 or 38), social (a post inviting a friend, 60 or 150), script (six short spoken lines, each max 22 Chinese or 56 English characters, in this order: opening, persona, recurring habit, suspense, catchphrase or leading award, closing). No invented achievements. Keep the numerical facts out of text. Use no markup.'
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
  if (!opts.ai && !opts.lines && !opts.enhanced) return {}
  let raw
  if (opts.enhanced) raw = sample(opts.lang)
  else if (opts.lines) {
    try {
      raw = JSON.parse(await readFile(opts.lines, 'utf8'))
    } catch {
      throw new Error('Cannot read --lines. Expected a JSON file with bilingual captions.')
    }
  } else {
    try {
      raw = await requestLines(report, env, opts.style)
    } catch {
      warn('AI captions unavailable. Check VIBE_AI_BASE_URL and VIBE_AI_MODEL. Using built-in captions.')
      return {}
    }
  }
  const lines = cleanLines(raw, report)
  const count = Object.values(lines).reduce((n, v) => n + Object.keys(v).length, 0)
  const story = cleanStory(raw?.story, report)
  if (!count && !story && !opts.lines) {
    warn('No valid AI content. Using built-in captions.')
    return {}
  }
  if (opts.lines && !count && !story) throw new Error('No valid captions in --lines for these awards.')
  if (count < 2 * (report.awards.length + (report.spotlights?.length ?? 0)))
    warn('Using ' + count + ' custom captions. Missing or invalid translations use built-in captions.')
  const origin = opts.enhanced ? 'sample' : opts.lines ? 'custom' : 'ai'
  if (story && ['zh', 'en'].some((lang) => Object.keys(story[lang] ?? {}).length < 5))
    warn('Missing or invalid story fields use local defaults.')
  return { lines, origin, story }
}
