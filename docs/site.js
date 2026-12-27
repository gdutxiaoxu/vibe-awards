const q = (s) => document.querySelector(s)
let zh = navigator.language.startsWith('zh')
let mode = location.hash === '#ai' ? 'ai' : 'demo'
function render() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  q('#lang').textContent = zh ? 'EN' : '中文'
  document.querySelectorAll('[data-zh]').forEach((el) => {
    el.dataset.en ??= el.innerHTML
    el.innerHTML = zh ? el.dataset.zh : el.dataset.en
  })
  const ai = mode === 'ai'
  const id = mode + (zh ? '-zh' : '-en')
  const lang = zh ? '' : ' --lang en'
  for (const b of document.querySelectorAll('[data-mode]'))
    b.setAttribute('aria-pressed', String(mode === b.dataset.mode))
  q('#description').textContent = ai
    ? zh
      ? '听 AI 讲你和它的故事，揭晓特别奖。试试专属颁奖词、六幕脚本和分享配文。'
      : 'Hear your year from your AI’s perspective. Unlock a jury prize, a personal story and a six-scene script.'
    : zh
      ? '猜口头禅，揭晓开发者画像，把你的编程习惯做成海报和短片。统计在本机完成。'
      : 'Guess your catchphrase, meet your developer persona and turn your coding habits into posters and a film. Computed locally.'
  q('#demo').href = id + '.html'
  q('#copy code').textContent = 'npx vibe-awards --demo' + (ai ? ' --enhanced' : '') + lang + ' --open'
  q('#local').textContent = 'npx vibe-awards' + lang + ' --open'
  q('#api').textContent = 'npx vibe-awards --ai --style narrator' + lang + ' --open'
  q('#guide').href =
    'https://github.com/gdutxiaoxu/vibe-awards/' + (zh ? '#readme' : 'blob/main/README.en.md')
  const v = q('video')
  v.src = id + '.mp4'
  v.setAttribute('aria-label', zh ? '十五秒颁奖演示' : '15 second demo')
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) v.play().catch(() => {})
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
