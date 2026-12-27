const $ = (s) => document.querySelector(s)
function challenge() {
  const fragment = location.hash.slice(1)
  if (fragment.length > 96) throw new Error()
  const [version, lang, type, ...codes] = atob(fragment).split('.')
  if (version !== '1' || !['zh', 'en'].includes(lang)) throw new Error()
  const zh = lang === 'zh'
  document.documentElement.lang = zh ? 'zh-CN' : 'en'
  const t = (cn, en) => (zh ? cn : en)
  let title, labels, answer
  if (type === 'p') {
    if (!codes.every((v) => /^\d{1,2}$/.test(v))) throw new Error()
    answer = Number(codes.pop())
    labels = codes.map((i) => phrases[Number(i)])
    if (
      labels.some((v) => !v) ||
      !labels[answer] ||
      labels.length < 2 ||
      labels.length > 4 ||
      new Set(labels).size !== labels.length
    )
      throw new Error()
    title = t('猜猜我最常对 AI 说哪句？', 'What do I say to AI most often?')
  } else if (type === 'r' && codes.length === 1 && Object.hasOwn(roles, codes[0])) {
    const keys = Object.keys(roles)
    const start = keys.indexOf(codes[0])
    const options = [0, 2, 4, 6].map((n) => keys[(start + n) % keys.length]).sort()
    labels = options.map((key) => roles[key][zh ? 0 : 1])
    answer = options.indexOf(codes[0])
    title = t('猜猜我的开发者画像？', 'Which coding persona did I get?')
  } else throw new Error()
  $('.kicker').textContent = t('好友挑战', 'FRIEND CHALLENGE')
  $('h1').textContent = title
  $('.primary').textContent = t('我也要玩 →', 'Make my own →')
  $('p').textContent = t('选一个答案，结果只在本页显示。', 'Pick one. Your answer stays on this page.')
  labels.forEach((label, index) => {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = () => {
      const buttons = document.querySelectorAll('.answers button')
      buttons.forEach((item) => (item.disabled = true))
      buttons[answer].classList.add('right')
      $('p').textContent =
        (index === answer ? t('猜中了！', 'You got it! ') : t('答案是 ', 'The answer is ')) +
        labels[answer]
    }
    $('.answers').append(b)
  })
}
try {
  challenge()
} catch {
  $('h1').textContent = '挑战链接无效 · Invalid challenge'
}
window.addEventListener('hashchange', () => location.reload())
