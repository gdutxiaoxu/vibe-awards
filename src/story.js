// Text is untrusted. All metrics, including the special award's evidence, stay local.
export function validText(value, lang, limit) {
  if (typeof value !== 'string') return
  const s = value.trim()
  if (!s || [...s].length > limit || /[\p{C}<>@#\p{N}]|https?:|www\.|[\\/]/iu.test(s)) return
  if (lang === 'en' ? !/[a-z]/i.test(s) || /\p{Script=Han}/u.test(s) : !/\p{Script=Han}/u.test(s)) return
  return s
}
export const limits = { portrait: [52, 140], summary: [100, 250], special: [14, 38], social: [60, 150] }
export function cleanStory(raw, report) {
  const ids = new Set([...report.awards, ...(report.spotlights ?? [])].map((a) => a.id))
  const evidence = Array.isArray(raw?.evidence)
    ? [...new Set(raw.evidence.filter((id) => ids.has(id)))].slice(0, 2)
    : []
  const story = { evidence }
  for (const lang of ['zh', 'en']) {
    const text = {}
    for (const [key, max] of Object.entries(limits)) {
      if (key === 'special' && !evidence.length) continue
      const s = validText(raw?.[lang]?.[key], lang, max[lang === 'zh' ? 0 : 1])
      if (s) text[key] = s
    }
    const script = raw?.[lang]?.script
    if (Array.isArray(script) && script.length === 6) {
      const lines = script.map((s) => validText(s, lang, lang === 'zh' ? 22 : 56))
      if (lines.every(Boolean)) text.script = lines
    }
    if (Object.keys(text).length) story[lang] = text
  }
  return story.zh || story.en ? story : undefined
}

export function makeStory(awards, lang, story, origin) {
  const pick = (zh, en) => (lang === 'zh' ? zh : en)
  const persona = awards.find((a) => a.id === 'persona') ?? awards[0]
  const first = awards[0]
  const other =
    awards.find((a) => !['persona', 'phrase', 'moment', persona.role].includes(a.id)) ?? first
  const custom = story?.[lang] ?? {}
  const evidence = custom.special ? story.evidence : [persona.id]
  const line = (a) => a.standard ?? a.line
  return {
    portrait: line(persona),
    summary: [...new Set([line(other), line(first)])].join(' '),
    social: line(first),
    special: pick('评审团特别奖', 'Jury Prize'),
    ...custom,
    evidence,
    fields: Object.keys(custom),
    source: Object.keys(custom).length ? origin : 'built-in',
    // Each line lasts five seconds. The surrounding titles and counts are drawn locally.
    focus: other.id,
    script: custom.script ?? [
      pick('这一年，我和 AI 有个约定。', 'My AI and I made a pact.'),
      line(persona),
      line(other),
      pick('再回头看看，最像我的是哪一句？', 'Which line sounds the most like me?'),
      line(first),
      pick('下一幕，等我按下回车。', 'The next act starts when I hit Enter.'),
    ],
  }
}
