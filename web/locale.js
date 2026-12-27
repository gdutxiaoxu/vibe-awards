const t = (zh, en) => (ui.lang === 'en' ? en : zh)
const awards = () =>
  (ui.lang === data.lang ? data.awards : data.alternate).map((a) => ({
    ...a,
    line: ui.roast ? (a.roast ?? a.line) : (a.standard ?? a.line),
  }))
const unit = (a) => t(a.unit, ' ' + a.unit)
const invitation = () =>
  fmt(data.sessions) +
  t(
    ' 场对话，今晚你是主角。',
    data.sessions === 1 ? ' chat. Tonight is yours.' : ' chats. Tonight is yours.',
  )
const subtitle = () => t('你的 AI 编程颁奖典礼', 'Your AI Coding Awards')
function edition() {
  const a = awards().find((x) => x.lineSource)
  const story = data.stories[ui.lang]
  const source = story.fields.length ? story.source : a?.lineSource
  return (
    {
      ai: t('AI 增强', 'AI edition'),
      custom: t('定制内容', 'Custom edition'),
      sample: t('AI 增强示例', 'AI sample'),
    }[source] ?? t('纯本地版', 'Local edition')
  )
}
function localize() {
  q('.year').textContent = data.year + ' · ' + (data.demo ? 'DEMO · ' : '') + edition()
  for (const el of all('.library'))
    el.textContent = data.film
      ? t('年度故事与影片 →', 'Story & film →')
      : t('年度故事与奖项 →', 'Story & awards →')
  q('.review [data-go="0"]').textContent = t('再次开启典礼', 'Replay the ceremony')

  q('.tone').setAttribute('aria-pressed', String(ui.roast))
  root.lang = document.documentElement.lang = t('zh-CN', 'en')
  const labels = {
    '.tone': ui.roast ? ['毒舌 ✓', 'Roast ✓'] : ['毒舌', 'Roast'],
    '.invite': ['邀请朋友猜猜看 ↗', 'Challenge a friend ↗'],
    '.notice': [
      '链接包含候选项和答案，可被解读。不含昵称、次数、日期或对话。',
      'The link encodes the quiz and answer. No names, counts, dates or chat text.',
    ],
    '[data-action="link"]': ['复制链接', 'Copy link'],
    '.lang': ['EN', '中文'],
    '.back': ['返回', 'Back'],
    '.open .lead b': ['开启典礼', 'Start the show'],
    '.open .minor': ['先看分享卡', 'Preview share cards'],
    '.quiz .tag': ['年度口头禅', 'Catchphrase of the Year'],
    '.quiz h2': ['这几句话里，你最常对 AI 说哪句？', 'Which of these did you say most often?'],
    '.quiz .minor': ['直接揭晓', 'Skip to the reveal'],
    '.won .lead b': ['生成分享卡', 'Make a share card'],
    '[data-step="-1"]': ['← 上一奖', '← Previous'],
    '[data-step="1"]': ['下一奖 →', 'Next →'],
    '.select b': ['分享奖项', 'Award'],
    '[data-ratio="0"]': ['X 横版', 'X landscape'],
    '[data-ratio="1"]': ['竖版海报', 'Portrait'],
    '.anon b': ['匿名分享', 'Anonymous'],
    '[data-action="save"] b': ['保存图片', 'Save image'],
    '[data-action="show"]': ['查看原图', 'Full size'],
    summary: ['数据来源与统计口径', 'Data and methodology'],
    '[data-action="close"]': ['收起原图 ×', 'Close ×'],
    '.zoom div': ['长按或右键保存图片', 'Press and hold or right-click to save'],
  }
  for (const [selector, pair] of Object.entries(labels)) q(selector).textContent = t(...pair)
  const accessible = {
    '.home': ['回到开场', 'Home'],
    '.cup': ['刻着命令行符号的奖杯', 'Trophy with a command prompt'],
    '.themes': ['主题', 'Theme'],
    '.lang': ['English', '中文'],
    '.formats': ['分享比例', 'Aspect ratio'],
    select: ['分享奖项', 'Award'],
    '.identity input': ['分享昵称', 'Nickname'],
    textarea: ['分享配文', 'Caption'],
  }
  for (const [selector, pair] of Object.entries(accessible))
    q(selector).setAttribute('aria-label', t(...pair))
  nick.placeholder = t('填写昵称', 'Nickname')
  root.setAttribute('aria-label', subtitle())
  q('.invitation').textContent = invitation()
  q('.sub').textContent = subtitle()
  picker.replaceChildren(...awards().map((a, i) => new Option(a.label, i)))
  const lines = data.demo
    ? [t('演示数据，未读取会话。', 'Demo data. No history was read.')]
    : Object.entries(data.sources).map(([id, r]) => {
        const warn = [
          r.errors && r.errors + t(' 个文件读取失败', ' unreadable files'),
          r.malformed && r.malformed + t(' 条异常', ' invalid records'),
          r.oversized && r.oversized + t(' 条超长记录跳过', ' oversized records skipped'),
          r.estimated && r.estimated + t(' 条估算时间', ' estimated dates'),
        ]
          .filter(Boolean)
          .join(', ')
        return (
          id +
          ' · ' +
          r.sessions +
          t(' 场 / ', ' chats / ') +
          r.messages +
          t(' 条', ' prompts') +
          (warn ? ' (' + warn + ')' : '')
        )
      })
  const n = awards().filter((a) => a.lineSource).length
  q('.sources').textContent = [
    ...lines,
    edition() +
      ' · ' +
      data.stories[ui.lang].fields.length +
      t(
        ' 项定制故事内容，其余使用内置文案。特别奖为娱乐解读。',
        ' custom story fields. Defaults fill gaps. Special awards are for fun.',
      ),
    t(
      '按本地自然年统计。Cursor 缺少消息时间时，用会话创建时间或文件修改时间估算。不同客户端留存范围不同。',
      'Local calendar year. Cursor dates may use conversation start or file modification times. App history coverage varies.',
    ),
    t(
      '口头禅只匹配内置短句，保留原文。关键词奖反映话题，不代表完成任务。',
      'Catchphrases match a fixed list and retain the original language. Topics count mentions, not completed work.',
    ),
    n
      ? t(
          '个性化颁奖词 ' + n + ' 条，其余使用内置文案。',
          n + ' personalized captions. Remaining captions use built-in text.',
        )
      : t('使用内置颁奖词。', 'Built-in captions.'),
  ].join('\n')
  applyTheme()
}
