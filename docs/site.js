const q = (s) => document.querySelector(s)
let zh = navigator.language.startsWith('zh')
let mode = ['ai', 'demo'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'creative'
let step = 0
const t = (cn, en) => (zh ? cn : en)
const briefs = [
  {
    id: 'letter',
    label: ['年末信', 'A letter to me'],
    title: ['写给我的一封信', 'A letter to me'],
    preview: [
      '一月，你怕有人开进隧道，还得腾出手找开关。四月，你盯上了地图闪白的那一帧。两次你都说先别写代码。我想，你在意的也许是司机得把眼睛从路上移开多久。',
      'In January you worried about a driver hunting for a switch in a tunnel. In April you stopped at a single white frame. Maybe the unit you cared about all along was time with eyes off the road.',
    ],
    task: [
      '写一封只可能寄给我的信。找一件前后呼应的小事，说说你后来才看懂了什么。别刻意安慰我。',
      'Write a letter only I could receive. Revisit a small detail that took on a different meaning later. Be candid.',
    ],
  },
  {
    id: 'readiness',
    label: ['AI 竞争力', 'AI readiness'],
    title: ['AI 时代竞争力评估', 'Where does AI help me?'],
    preview: [
      '助手从猜测底图重载，走到了报告占位图闪白。诊断有了新方向。还要看修复前后的同一段录像，才能判断这次合作有没有改善体验。',
      'The assistant moved from guessing about a map reload to reporting a white placeholder. That gives us a lead. A matched before-and-after recording would tell us whether the experience improved.',
    ],
    task: [
      '评估 AI 在哪里改变了我的工作结果，哪里仍靠我盯着。给出正反证据，直说你的判断和什么会让你改口。',
      'Assess where AI changed my results and where I still supervise. Weigh contrary evidence and tell me what would change your verdict.',
    ],
  },
  {
    id: 'after-done',
    label: ['完成之后', 'After “done”'],
    title: ['AI 说完成之后', 'What came back after “done”?'],
    preview: [
      '十月，助手说检查通过了。下一句是请求提交。这是交接，算不上返工。记录到此为止，提交结果仍然未知。',
      'In October the assistant reported a passing check. The next request was to commit. That looks like a handoff, not rework. The record ends before we see a commit.',
    ],
    task: [
      '追踪 AI 声称完成后我又回来收尾的事。区分新需求、授权和遗漏，给我一个能少追问一次的检查办法。',
      'Trace what came back to me after AI claimed success. Separate new work and approvals from omissions. Suggest one check that could save a follow-up.',
    ],
  },
  {
    id: 'one-tool',
    label: ['只留一个工具', 'Keep one tool'],
    title: ['如果只能保留一个工具', 'If I kept one tool'],
    preview: [
      '地图在三个不同月份出现，明信片只出现过一次。谁在持续用它们？记录没说。要决定维护谁，我会先问上一次有人主动回来用是什么时候。',
      'The map appears in three months and the postcard in one. Who kept using either? The chats don’t say. Before choosing, I’d look for the last time someone came back unprompted.',
    ],
    task: [
      '如果只够维护一个工具，你建议留哪个？比较后续复用、维护代价和替代办法。缺少使用证据就告诉我先验证什么，别改动项目。',
      'If I could maintain one tool, which should it be? Weigh reuse, upkeep and alternatives. Identify missing evidence. Leave projects untouched.',
    ],
  },
  {
    id: 'beliefs',
    label: ['认知变化', 'Changed minds'],
    title: ['我的年度认知变化', 'What changed my mind?'],
    preview: [
      '原以为你从重设计变成了重测试。回看一月和四月，问题不同，习惯倒是一样。动手之前，先把问题说具体。',
      'I thought you had switched from design to testing. January and April suggest a constant instead. Before coding, you wanted a concrete problem.',
    ],
    task: [
      '寻找我改变主意的时刻，追到后来的一次选择。检查是否只是场景不同，没变的原则也值得写。',
      'Find a belief I reconsidered and trace it to a later choice. Test whether only the circumstances changed. A principle that held up matters too.',
    ],
  },
  {
    id: 'advice',
    label: ['明年三件事', 'Three bets'],
    title: ['给明年的自己三个建议', 'Three bets for next year'],
    preview: [
      '下一次主题切换时，录下过渡过程。只看首尾两张截图，很可能会错过中间那一帧。现有记录只够支持这一条。',
      'Next time you switch themes, record the transition. Two stills can miss the single frame between them. This is the one bet the record supports.',
    ],
    task: [
      '给明年的我三个有依据的建议。说清何时试、代价和停止条件。证据薄弱时少写，别凑数。',
      'Suggest three bets for next year. Give each a trigger, cost and reason to stop. Offer fewer if the evidence is thin.',
    ],
  },
  {
    id: 'manual',
    label: ['协作说明书', 'Working with me'],
    title: ['我的 AI 使用说明书', 'How to work with me'],
    preview: [
      '碰到地图显示异常时，先给我看能否重现，再谈补丁。这个偏好有具体场景，别把它变成每次改字都要录屏的规矩。',
      'For a map glitch, show me a reproduction before proposing a patch. Keep that advice tied to visual issues. A typo shouldn’t need a screen recording.',
    ],
    task: [
      '给下一位 Agent 写协作说明。区分稳定偏好和单个项目的例外，给出实用例子。只交草稿，不修改设置或记忆。',
      'Draft a guide for my next agent. Separate durable preferences from project exceptions. Show how to respond. Do not edit settings or memory.',
    ],
  },
  {
    id: 'awards',
    label: ['年度颁奖', 'Year in awards'],
    title: ['年度颁奖典礼', 'Year in awards'],
    preview: [
      '最佳暂停键奖，颁给那句“先别改代码”。在底图差点背锅的时候，你多问了一句，能不能先复现？',
      'Best Use of the Pause Button goes to “Hold off on coding.” Just as the map tiles were about to take the blame, you asked to see the glitch happen again.',
    ],
    task: [
      '自由创作一场年度颁奖典礼。选一个我能认出来的瞬间，写出值得再做一次的事。分享版匿名，别发布。',
      'Create an original awards show. Choose a moment I’ll recognize and celebrate a decision worth repeating. Anonymize the shareable piece and keep it private.',
    ],
  },
]
let selected = 0
let personal = false
for (const [i, brief] of briefs.entries()) {
  const btn = document.createElement('button')
  btn.dataset.brief = brief.id
  btn.onclick = () => {
    selected = i
    showBrief()
  }
  q('.briefs').append(btn)
}
function showBrief() {
  const brief = briefs[selected]
  document.querySelectorAll('[data-brief]').forEach((btn, i) => {
    btn.textContent = t(...briefs[i].label)
    btn.setAttribute('aria-pressed', String(i === selected))
  })
  q('#sheet').textContent = '0' + (selected + 1) + ' / 08'
  q('#topic').textContent = t(...brief.title)
  q('#excerpt').textContent = t(...brief.preview)
  q('#personal').setAttribute('aria-pressed', String(personal))
  q('#synthetic').setAttribute('aria-pressed', String(!personal))
  const scope = personal
    ? t(
        '只看我今年的本机真实聊天，先检查时间和来源覆盖。',
        'Use only my real local chats from this year. Check dates and coverage first.',
      )
    : t(
        '每次查询都加 --demo，只用虚构会话，不读我的记录。',
        'Use --demo for every query. Only fictional chats, never my history.',
      )
  const task = t(...brief.task)
  const end = t(
    '回看前后文，区分我的要求、AI 的说法和已验证的结果。依据单列，形式自由。',
    'Read surrounding turns. Separate requests, AI claims and verified outcomes. Keep evidence separate. Choose the form freely.',
  )
  q('#request').textContent = zh
    ? '用 vibe-awards「' + t(...brief.title) + '」。' + scope + task + end
    : 'Use vibe-awards “' + t(...brief.title) + '”. ' + [scope, task, end].join(' ')
  q('#copied').textContent = ''
}
q('#personal').onclick = () => {
  personal = true
  showBrief()
}
q('#synthetic').onclick = () => {
  personal = false
  showBrief()
}
function flip(back) {
  q('#front').hidden = back
  q('#back').hidden = !back
  q('#flip').textContent = back ? t('回到正面 ↙', 'Front ↙') : t('翻到背面 ↗', 'Read it ↗')
}

function showStep() {
  const prompt = q('.prompt code').textContent
  const examples = [
    [
      'npx vibe-awards@0.6.0 stats --demo',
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
      'npx vibe-awards@0.6.0 search "先别改代码" --demo',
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
      'npx vibe-awards@0.6.0 context demo_9c10e84ca14bf15c --demo --around 2',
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
  showBrief()
  q('#make').href = creative ? '#templates' : '#start'
  q('#make').textContent = creative
    ? t('挑一个模板 ↘', 'Pick a prompt ↘')
    : t('在本机生成 ↘', 'Make yours ↘')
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
        '从真实聊天里，写一封只可能寄给你的信，或追一追 AI 说「完成」之后发生的事。八个创作模板，形式由你和 Agent 决定。',
        'Ask your agent for a letter only you could receive, or find out what happened after AI said “done”. Start with eight prompts or go your own way.',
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
    ? 'npx vibe-awards@0.6.0 sample --demo --format markdown'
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
async function copyText(code) {
  try {
    await navigator.clipboard.writeText(code.textContent)
    return true
  } catch {
    const range = document.createRange()
    range.selectNodeContents(code)
    getSelection().removeAllRanges()
    getSelection().addRange(range)
    return false
  }
}
q('#copy-brief').onclick = async () => {
  q('#copied').textContent = (await copyText(q('#request')))
    ? t('已复制，粘贴给 Agent 即可', 'Copied. Paste into your agent.')
    : t('已选中，请手动复制', 'Selected. Copy manually.')
}
for (const b of document.querySelectorAll('.copy'))
  b.onclick = async () => {
    const code = b.querySelector('code'),
      icon = b.querySelector('span')
    icon.textContent = (await copyText(code)) ? '✓' : t('已选中', 'Selected')
    setTimeout(() => (icon.textContent = '⧉'), 1800)
  }
render()
