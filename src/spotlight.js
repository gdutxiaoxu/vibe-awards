// Stable identifiers double as the vocabulary for anonymous friend challenges.
export const roles = {
  design: [
    '蓝图建筑师',
    'The Architect',
    '开工前，先给灵感画一张地图。',
    'Even my side quests get blueprints.',
    '方案与设计',
    'planning and design',
  ],
  test: [
    '漏洞侦探',
    'The Detective',
    '一句「应该好了」，故事才刚开始。',
    '“Probably fixed” is where my story starts.',
    '验证与测试',
    'testing',
  ],
  git: [
    '合并指挥官',
    'The Conductor',
    '我的谢幕词是一条提交指令。',
    'My curtain call is a commit message.',
    '版本管理',
    'version control',
  ],
  visual: [
    '画面导演',
    'The Director',
    '我让想法先在屏幕上亮个相。',
    'I ask my ideas to pose for a screenshot.',
    '视觉素材',
    'visuals',
  ],
  research: [
    '好奇探险家',
    'The Explorer',
    '每个答案后面，我都藏了一个为什么。',
    'Every answer gets a follow-up question.',
    '搜索与调研',
    'research',
  ],
  polish: [
    '细节雕刻师',
    'The Sculptor',
    '我喜欢把能用的东西磨到好用。',
    'My favorite feature is a finishing touch.',
    '优化与打磨',
    'refinement',
  ],
  open: [
    '灵感发起人',
    'The Spark',
    '一个问题，就能点亮一场新对话。',
    'Every new idea gets a fresh chat.',
    '新对话',
    'new chats',
  ],
}
export function spotlight(strong, hits, sessions, days) {
  if (!sessions.size) return []
  const role = strong[0]?.[0] ?? 'open'
  const info = roles[role]
  const tied = strong.length > 1 && hits.get(role).size === hits.get(strong[1][0]).size
  const basis =
    role === 'open'
      ? '未命中主题词，以有效会话数为依据。'
      : '涉及「' + info[4] + '」的会话数' + (tied ? '并列最多。' : '最多。')
  const cards = [
    {
      id: 'persona',
      role,
      tied,
      label: '开发者画像',
      title: info[0],
      line: info[2],
      value: hits.get(role)?.size ?? sessions.size,
      unit: '场',
      basis: basis + '仅用于娱乐。',
    },
  ]
  let peak = 0,
    date
  for (const [day, n] of days)
    if (n > peak || (n === peak && day < date)) {
      date = day
      peak = n
    }
  if (date)
    cards.push({
      id: 'moment',
      date,
      label: '年度名场面',
      title: Number(date.slice(5, 7)) + '月' + Number(date.slice(8)) + '日',
      value: peak,
      unit: '条',
      line: '这一天，回车键没有休息。',
      basis: '按本地日期统计，输入最多的一天。并列取最早，排除估算时间。',
    })
  return cards
}
export function englishSpotlight(a) {
  if (a.id === 'persona') {
    const info = roles[a.role]
    return [
      'Developer Persona',
      info[1],
      info[3],
      (a.role === 'open'
        ? 'Based on chat count when no topic matches.'
        : (a.tied ? 'Joint top topic: ' : 'Top topic: ') + info[5] + ' by distinct chat count.') +
        ' Just for fun.',
    ]
  }
  if (a.id === 'moment')
    return [
      'Moment of the Year',
      new Date(a.date + 'T12:00:00Z').toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      }),
      'My Enter key earned a vacation.',
      'Most prompts in one local day. Earliest tie wins. Estimated dates excluded.',
    ]
}
const jokes = {
  persona: ['我的开发者画像，连 AI 都想申请调岗。', 'My AI just asked for a team transfer.'],
  phrase: ['我快把这句话说成系统提示词了。', 'At this point it belongs in the system prompt.'],
  moment: ['回车键想起这天，至今还会抖。', 'My Enter key still flinches at this date.'],
  sessions: ['每开一个新窗口，就当上次的坑没挖过。', 'New chat, same plot hole.'],
  design: ['方案的方案，也该写份方案了。', 'My plan needs a plan for its planning phase.'],
  test: ['我连「测试通过」都想再测试一遍。', 'I want a test for the test that passed.'],
  git: ['我负责说提交，AI 负责面对冲突。', 'I say commit. AI gets the conflict.'],
  visual: ['我说再截一张，硬盘说冷静一点。', 'I ask for a screenshot. My disk begs for mercy.'],
  research: ['查完最后一个问题，就剩最后十个了。', 'One last search turned into a browser tab zoo.'],
  polish: ['最终版的文件名，已经放不下最终了。', 'The filename ran out of room for “final”.'],
  night: ['我没熬夜，我在给明天做晨会。', 'I call it tomorrow’s stand-up.'],
  days: ['我和 AI 比我和健身房熟。', 'My AI sees me more often than my gym.'],
  messages: ['如果按回车算步数，我早就达标了。', 'If keystrokes counted as steps, I’d be an athlete.'],
  longest: ['我说简单问下，后来聊出了续集。', 'My quick question got a sequel.'],
}
export const roastLine = (id, locale) => jokes[id]?.[locale === 'en' ? 1 : 0]
