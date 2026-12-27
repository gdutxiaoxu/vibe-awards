const q = (s) => document.querySelector(s)
let zh = navigator.language.startsWith('zh')
let mode = ['ai', 'demo'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'creative'
let step = 0
const t = (cn, en) => (zh ? cn : en)
function flip(back) {
  q('#front').hidden = back
  q('#back').hidden = !back
  q('#flip').textContent = back ? t('回到正面 ↙', 'Front ↙') : t('翻到背面 ↗', 'Read it ↗')
}

function showStep() {
  const prompt = q('.prompt code').textContent
  const examples = [
    [
      'npx vibe-awards@0.5.0 stats --demo',
      [
        ['04', t('段虚构会话', 'fictional sessions')],
        ['09', t('条用户输入', 'user prompts')],
        ['01 · 04 · 07 · 10', t('有记录的月份', 'active months')],
      ],
      t(
        '先看覆盖范围和数量，无需向 Agent 展示聊天正文。',
        'Start with coverage and counts. This output contains no chat text.',
      ),
    ],
    [
      'npx vibe-awards@0.5.0 search "先别改代码" --demo',
      [
        [
          '01.10',
          t(
            '先别改代码。我想给地图加一个夜间模式。',
            'Hold off on coding. I want a night mode for the map.',
          ),
        ],
        ['04.10', t('先别改代码，能不能先复现？', 'Before changing code, can we reproduce this?')],
      ],
      t(
        '同一句开头，一次为了设计，一次为了定位问题。',
        'Two pauses. One to design, another to diagnose. Excerpts translated from Chinese.',
      ),
    ],
    [
      'npx vibe-awards@0.5.0 context demo_9c10e84ca14bf15c --demo --around 2',
      [
        [t('助手', 'AI'), t('我怀疑是底图重新加载。', 'I suspect a map reload.')],
        [t('用户', 'User'), t('先别改代码，能不能先复现？', 'Can we reproduce it first?')],
        [
          t('助手', 'AI'),
          t('复现了。占位图先画了一帧白色。', 'I saw it. The placeholder flashed white first.'),
        ],
      ],
      t(
        '节选自四月的会话。助手提出了新解释，记录里没有修复结果。',
        'April excerpts, translated. The assistant offered a new explanation. There is no recorded fix here.',
      ),
    ],
    [
      prompt,
      [
        [
          t('构思', 'Concept'),
          t(
            '一个白色像素，从屏幕落在山路上。',
            'A white pixel moves from the screen to a mountain road.',
          ),
        ],
        [t('形式', 'Format'), t('一张能翻面的网页明信片。', 'A two-sided illustrated postcard.')],
      ],
      t(
        '复制给装有 Skill 的 Agent。也可以让它写信、画海报、做网页或短片。',
        'Copy the prompt into your agent with the Skill installed. A letter, poster, site or short film could all work.',
      ),
    ],
  ]
  const [code, rows, note] = examples[step]
  q('.example code').textContent = code
  q('.reason').textContent = note
  q('.rows').replaceChildren(
    ...rows.map(([label, body]) => {
      const row = document.createElement('div'),
        tag = document.createElement('b')
      tag.textContent = label
      row.append(tag, document.createTextNode(body))
      return row
    }),
  )
  for (const btn of document.querySelectorAll('[data-step]'))
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.step) === step))
}
q('#flip').onclick = () => flip(q('#back').hidden)
for (const btn of document.querySelectorAll('[data-step]'))
  btn.onclick = () => {
    step = Number(btn.dataset.step)
    showStep()
  }
function render() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  q('#lang').textContent = zh ? 'EN' : '中文'
  document.querySelectorAll('[data-zh]').forEach((el) => {
    el.dataset.en ??= el.innerHTML
    el.innerHTML = zh ? el.dataset.zh : el.dataset.en
  })
  const creative = mode === 'creative'
  q('.post-wrap').hidden = !creative
  q('aside').hidden = creative
  flip(!q('#back').hidden)
  showStep()
  q('h1').innerHTML = creative
    ? t('把 AI 对话<br>变成<em>你的故事。</em>', 'Your chats.<br><em>Your story.</em>')
    : t('这一年，你最常<br>对 AI <em>说哪句？</em>', 'What’s your<br><em>AI catchphrase?</em>')
  const ai = mode === 'ai'
  const id = (creative ? 'ai' : mode) + (zh ? '-zh' : '-en')
  const lang = zh ? '' : ' --lang en'
  for (const b of document.querySelectorAll('[data-mode]'))
    b.setAttribute('aria-pressed', String(mode === b.dataset.mode))
  q('#description').textContent = creative
    ? t(
        '一句「先别改代码」，后来成了一张明信片。让 Agent 从聊天里找到值得讲的瞬间，自选形式，做成网页、海报或短片。',
        '“Hold off on coding” became a postcard. Let your agent find a moment in your history and turn it into a website, a poster or a film.',
      )
    : ai
      ? zh
        ? '听 AI 讲你和它的故事，揭晓特别奖。试试专属颁奖词、六幕脚本和分享配文。'
        : 'Hear your year from your AI’s perspective. Unlock a jury prize, a personal story and a six-scene script.'
      : zh
        ? '猜口头禅，揭晓开发者画像，把你的编程习惯做成海报和短片。统计在本机完成。'
        : 'Guess your catchphrase, meet your developer persona and turn your coding habits into posters and a film. Computed locally.'
  q('#demo').href = creative ? '#process' : id + '.html'
  q('#demo').textContent = creative
    ? t('看看怎么做的 ↓', 'See how it works ↓')
    : t('体验模拟颁奖 →', 'Play the demo →')
  q('#copy code').textContent = creative
    ? 'npx vibe-awards@0.5.0 sample --demo --format markdown'
    : 'npx vibe-awards --demo' + (ai ? ' --enhanced' : '') + lang + ' --open'
  q('#local').textContent = 'npx vibe-awards' + lang + ' --open'
  q('#api').textContent = 'npx vibe-awards --ai --style narrator' + lang + ' --open'
  q('#guide').href =
    'https://github.com/gdutxiaoxu/vibe-awards/' + (zh ? '#readme' : 'blob/main/README.en.md')
  const v = q('video')
  if (creative) {
    v.pause()
    v.removeAttribute('src')
    v.load()
  } else {
    v.src = id + '.mp4'
    v.setAttribute('aria-label', zh ? '十五秒颁奖演示' : '15 second demo')
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {})
  }
  for (const card of document.querySelectorAll('[data-theme]')) {
    const src = id + '-' + card.dataset.theme + '.jpg'
    card.href = src
    card.querySelector('img').src = src
  }
}
q('#lang').onclick = () => {
  zh = !zh
  render()
}
for (const b of document.querySelectorAll('[data-mode]'))
  b.onclick = () => {
    mode = b.dataset.mode
    render()
  }
for (const b of document.querySelectorAll('.copy'))
  b.onclick = async () => {
    const code = b.querySelector('code'),
      icon = b.querySelector('span')
    try {
      await navigator.clipboard.writeText(code.textContent)
      icon.textContent = '✓'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      icon.textContent = zh ? '已选中' : 'Selected'
    }
    setTimeout(() => (icon.textContent = '⧉'), 1800)
  }
render()
