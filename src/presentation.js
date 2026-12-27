import { makeStory } from './story.js'
import { englishSpotlight, roastLine } from './spotlight.js'
import { phrases } from './awards.js'
export const themes = ['velvet', 'aurora', 'arcade']
export const languages = ['zh', 'en']
const english = {
  phrase: [
    'Catchphrase of the Year',
    null,
    'My keyboard has a favorite sentence.',
    'Most frequent exact match in a fixed phrase list, ignoring case and trailing punctuation.',
  ],
  sessions: [
    'Best Opening Act',
    'Fresh Starts',
    'Every chat began with a what-if.',
    'Distinct conversations with at least one user input, grouped by app and ID.',
  ],
  design: ['Best Blueprint', 'Plan First', 'Even my side quests have a roadmap.'],
  test: ['Quality Control', 'Run It Again', '“Should work” is my cue to test.'],
  git: ['Version Control', 'Commit Ritual', 'My favorite closing line starts with git.'],
  visual: ['Best Director', 'Show Me', 'A screenshot is worth a thousand prompts.'],
  research: ['Best Detective', 'Dig Deeper', 'My search bar learned to ask questions.'],
  polish: ['Best Edit', 'One More Pass', 'Final is a working title.'],
  night: [
    'After Hours',
    'Night Shift',
    'Some ideas refuse to keep office hours.',
    'Dates with an input from midnight to 4:59 a.m. local time, excluding estimates.',
  ],
  days: [
    'Frequent Flyer',
    'On Set',
    'My AI and I kept meeting like this.',
    'Local dates with a user input, excluding estimates.',
  ],
  messages: [
    'Best Screenplay',
    'My Lines',
    'I wrote the prompts. AI got the next line.',
    'Text inputs excluding assistant responses and tool results.',
  ],
  longest: [
    'Best Feature',
    'Long Take',
    'One quick question became a miniseries.',
    'Most user inputs in a single conversation.',
  ],
  peak: [
    'Peak Performance',
    'Busiest Day',
    'My Enter key earned a vacation.',
    'Most user inputs on a single local date, excluding estimates.',
  ],
}
const units = { 次: 'time', 场: 'chat', 条: 'prompt', 天: 'day', 夜: 'night' }
const quips = {
  帮忙提交一下: 'My Git shortcut is six Chinese characters.',
  '好的，按照上面的方案开始修改': 'The plan has my blessing.',
  '好的，开始修改': 'My green light comes in six characters.',
  给出方案: 'First, show me the plan.',
  仔细思考: 'I give my AI time to think.',
  继续: 'My favorite button is a word.',
  帮我看看: 'My second pair of eyes lives in a terminal.',
  开始修改: 'That was the entire kickoff meeting.',
  帮忙看一下: 'My pair programmer is always on call.',
  好的: 'We agree on a lot.',
  先不要修改: 'Hands off the keyboard. For now.',
  提交一下: 'My sign-off doubles as a Git command.',
}
const chineseQuips = {
  'ship it': '我的收工仪式只要两个词。',
  continue: '我的播放键写着一个单词。',
  'go ahead': '两个词，开绿灯。',
  'fix it': '两个词，外加一点信任。',
  'looks good': '我的极速代码评审。',
  'please proceed': '礼貌也能提高效率。',
}
function translate(a, lang) {
  if (lang === 'zh')
    return { ...a, line: a.id === 'phrase' ? (chineseQuips[a.title] ?? a.line) : a.line }
  const [label, title, line, basis] = englishSpotlight(a) ?? english[a.id]
  return {
    ...a,
    label,
    title: title ?? a.title,
    line: a.id === 'phrase' ? (quips[a.title] ?? a.line) : line,
    unit: units[a.unit] + (a.value === 1 ? '' : 's'),
    basis:
      (basis ?? 'Chats mentioning this topic, counted once per chat. Completion is not inferred.') +
      (a.tied ? ' One of multiple tied phrases.' : ''),
  }
}
export function present(
  report,
  {
    lang = 'zh',
    theme = 'velvet',
    roast = false,
    lines = {},
    origin = 'built-in',
    story,
    film = false,
  } = {},
) {
  const versions = {}
  const sequence = [...report.awards]
  sequence.splice(sequence[0]?.id === 'phrase' ? 1 : 0, 0, ...(report.spotlights ?? []))
  const challenge = report.choices.length
    ? {
        kind: 'phrase',
        ids: report.choices.map((x) => phrases.findIndex(([p]) => p === x)),
        answer: report.choices.indexOf(report.awards[0]?.title),
      }
    : { kind: 'persona', role: report.spotlights?.[0]?.role }
  for (const locale of languages) {
    versions[locale] = sequence.map((a) => {
      const result = translate(a, locale)
      const line = lines[a.id]?.[locale]
      if (line) {
        result.line = line
        result.lineSource = origin
      }
      result.roast = roastLine(a.id, locale)
      if (roast && result.roast) {
        result.standard = result.line
        result.line = result.roast
      }
      return result
    })
  }
  return {
    ...report,
    challenge,
    film,
    stories: Object.fromEntries(
      languages.map((locale) => [locale, makeStory(versions[locale], locale, story, origin)]),
    ),
    roast,
    lang,
    theme,
    awards: versions[lang],
    alternate: versions[lang === 'zh' ? 'en' : 'zh'],
  }
}
