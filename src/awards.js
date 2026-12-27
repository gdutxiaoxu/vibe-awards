import { spotlight } from './spotlight.js'
import { readSource, locations, agents } from './readers.js'

// Only these literal phrases and aggregate counts may leave the analysis layer.
export const phrases = [
  ['帮忙提交一下', '我的 Git 快捷键是六个汉字。'],
  ['好的，按照上面的方案开始修改', '方案已阅，准奏。'],
  ['好的，开始修改', '六个字，结束了漫长的评审。'],
  ['给出方案', '键盘先放下，咱们聊聊思路。'],
  ['仔细思考', '我给 AI 的高频礼物是沉思时间。'],
  ['继续', '我负责按下对话里的播放键。'],
  ['帮我看看', '我的第二双眼睛住在终端里。'],
  ['开始修改', '开工仪式只需要四个字。'],
  ['帮忙看一下', '我的结对搭档随叫随到。'],
  ['好的', '这段人机关系，主打一个好商量。'],
  ['先不要修改', '先把手从键盘上拿开。'],
  ['提交一下', '我的收工仪式，简单明了。'],
  ['continue', 'My favorite button is a word.'],
  ['go ahead', 'Two words. Green light.'],
  ['ship it', 'My favorite release ritual.'],
  ['fix it', 'Two words and a little faith.'],
  ['looks good', 'Code review, speedrun edition.'],
  ['please proceed', 'Politeness scales.'],
]
const signals = [
  [
    'test',
    /测试|验证|验收|自测|回归|复现|\b(?:test[s]?|verify|reproduce)\b/i,
    '赛博质检员',
    '再验一遍',
    '我对「应该好了」保留意见。',
  ],
  [
    'design',
    /方案|思路|规划|设计|\b(?:plan|design|proposal)\b/i,
    '方案先行奖',
    '先聊方案',
    '写代码之前，我先开了个会。',
  ],
  [
    'git',
    /提交|推送|合并|\b(?:commit|push|merge)\b/i,
    '版本管理奖',
    '提交仪式',
    '代码写完了，我还有最后一句话。',
  ],
  [
    'visual',
    /截图|录屏|画图|海报|视频|示意图|screenshot|diagram|poster/i,
    '最佳视觉导演',
    '有图为证',
    '能用一张图说清的，就别写一页。',
  ],
  [
    'research',
    /调研|查资料|搜一下|搜索|查一下|research|look up|search/i,
    '最佳调查员',
    '刨根问底',
    '我的搜索框现在会追问了。',
  ],
  [
    'polish',
    /优化|精简|简化|润色|重构|改进|refactor|optimi[sz]e|simplify/i,
    '最佳打磨奖',
    '再改一版',
    '最后一版，通常还有下一版。',
  ],
]
function maximum(map) {
  let max = 0
  for (const n of map.values()) max = Math.max(max, n)
  return max
}
function normalize(s) {
  return s
    .normalize('NFKC')
    .trim()
    .replace(/[\s。！？.!?,，]+$/gu, '')
    .toLowerCase()
}
export function dayKey(d) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function counter(year) {
  const days = new Map(),
    sessions = new Map(),
    totals = new Map(),
    hits = new Map(),
    nights = new Set()
  const dictionary = new Map(phrases.map(([p]) => [normalize(p), p]))
  let messages = 0,
    dated = 0
  function accept({ agent, id, text, time, estimated }) {
    const date = new Date(time)
    if (date.getFullYear() !== year) return false
    messages++
    const key = agent + ':' + id
    sessions.set(key, (sessions.get(key) || 0) + 1)
    if (!estimated) {
      dated++
      const day = dayKey(date)
      days.set(day, (days.get(day) || 0) + 1)
      if (date.getHours() < 5) nights.add(dayKey(date))
    }
    const phrase = text.length <= 80 ? dictionary.get(normalize(text)) : null
    if (phrase) totals.set(phrase, (totals.get(phrase) || 0) + 1)
    for (const [name, re] of signals)
      if (re.test(text)) {
        if (!hits.has(name)) hits.set(name, new Set())
        hits.get(name).add(key)
      }
    return true
  }
  function finish(sources) {
    const awards = []
    const add = (id, label, title, value, unit, line, basis) => {
      if (value) awards.push({ id, label, title, value, unit, line, basis })
    }
    const sorted = [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'en'))
    const [first, count] = sorted[0] || []
    const winner = count >= 2 ? first : null
    if (winner)
      add(
        'phrase',
        '年度口头禅',
        winner,
        count,
        '次',
        phrases.find(([p]) => p === winner)[1],
        '内置短语中整句出现最多，忽略句末标点、英文大小写。' +
          (sorted[1]?.[1] === count ? '有并列，展示其中一句。' : ''),
      )
    if (winner && sorted[1]?.[1] === count) awards[0].tied = true
    const strong = signals
      .filter(([id]) => hits.has(id))
      .sort(([a], [b]) => hits.get(b).size - hits.get(a).size)
    if (!winner || strong.length < 3)
      add(
        'sessions',
        '年度对话奖',
        '开聊就有戏',
        sessions.size,
        '场',
        '每一次开场，都是一个新念头。',
        '至少有一条有效输入的会话，按来源和会话 ID 去重。',
      )
    for (const [id, , label, title, line] of strong.slice(0, 4))
      add(
        id,
        label,
        title,
        hits.get(id).size,
        '场',
        line,
        '曾在会话里提到相关关键词，按会话去重，未判断执行结果。',
      )
    if (nights.size)
      add(
        'night',
        '午夜场特别奖',
        '凌晨还在线',
        nights.size,
        '夜',
        '有些灵感，坚持要上夜班。',
        '当地时间 00:00 至 04:59 有输入的天数，排除估算时间。',
      )
    add(
      'days',
      '年度出勤奖',
      '常驻片场',
      days.size,
      '天',
      '和 AI 碰头的日子，攒成了一年。',
      '本地日期有输入的天数，排除估算时间。',
    )
    add(
      'messages',
      '最佳编剧',
      '人机对白',
      messages,
      '条',
      '剧本是我写的，下一句交给 AI。',
      '识别出的用户文本输入，排除助手回复和工具结果。',
    )
    if (awards.length < 5 && messages > sessions.size)
      add(
        'longest',
        '最佳长篇',
        '这场聊得久',
        maximum(sessions),
        '条',
        '一次开聊，写成了连续剧。',
        '单场会话中最多的用户输入条数。',
      )
    const options = winner
      ? [
          winner,
          ...phrases
            .map(([p]) => p)
            .filter(
              (p) =>
                p !== winner &&
                (!totals.has(p) || totals.get(p) < count) &&
                /[a-z]/i.test(p) === /[a-z]/i.test(winner),
            )
            .slice(0, 3),
        ]
      : []
    if (options.length) {
      const index = (messages + sessions.size) % options.length
      options.unshift(...options.splice(index))
    }
    return {
      year,
      sources,
      sessions: sessions.size,
      messages,
      dated,
      awards: awards.slice(0, 8),
      spotlights: spotlight(strong, hits, sessions, days),
      choices: options.length > 1 ? options : [],
    }
  }
  const topics = () => Object.fromEntries([...hits].map(([id, set]) => [id, set.size]))
  return { accept, finish, topics }
}
export async function analyze({ year, selected = agents, paths = locations(), onSource = () => {} }) {
  const meter = counter(year),
    reports = {}
  for (const agent of selected) {
    reports[agent] = await readSource(agent, paths[agent] ?? [], meter.accept)
    onSource(agent, reports[agent])
  }
  return meter.finish(reports)
}
export function demo(year, lang = 'zh') {
  const meter = counter(year)
  for (let i = 0; i < 1240; i++) {
    const id = String(i)
    const time = new Date(year, 0, 1 + (i % 327), i % 31 === 0 ? 2 : 14).getTime()
    const send = (text) => meter.accept({ id, agent: 'demo', text, time })
    if (lang === 'en') send(i < 486 ? 'ship it' : i < 720 ? 'go ahead' : 'Can we start with a plan?')
    else send(i < 486 ? '帮忙提交一下' : i < 720 ? '给出方案' : '帮我分析这个问题')
    if (i % 3 === 0) send(lang === 'en' ? 'Test this change' : '请测试这个改动')
    if (i % 7 === 0) send(lang === 'en' ? 'Take a screenshot' : '给一张截图')
  }
  return { ...meter.finish({}), demo: true }
}
