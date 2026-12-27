const ui = {
  lang: data.lang,
  roast: !!data.roast,
  theme: data.theme,
  scene: 0,
  index: 0,
  guess: null,
  vertical: false,
  anonymous: true,
  fromOpen: false,
}
const paper = q('.paper'),
  poster = q('.paper img'),
  zoom = q('.zoom'),
  copy = q('.copybox'),
  copyBtn = q('[data-action="copy"]')
const picker = q('select'),
  nick = q('.identity input')
const award = () => awards()[ui.index]
const fmt = (n) => n.toLocaleString('en-US')
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let wait, anim, copyId
function init() {
  q('.year').textContent = data.year + (data.demo ? ' · DEMO' : '')
  data.choices.forEach((choice, i) => {
    const b = document.createElement('button'),
      letter = document.createElement('i')
    b.dataset.pick = i
    letter.textContent = 'ABCD'[i]
    b.append(letter, choice)
    q('.choices').append(b)
  })
  localize()
  render()
  new ResizeObserver(paint).observe(stage)
}
function makePoster() {
  const a = award()
  poster.src = posterCanvas(ui.index, ui.vertical, ui.anonymous ? '' : nick.value.trim()).toDataURL()
  poster.alt = a.label + ' · ' + display(a) + ' · ' + a.value + unit(a)
  q('.zoom img').alt = poster.alt
  q('.zoom img').src = poster.src
  paper.classList.toggle('portrait', ui.vertical)
  q('textarea').value = [
    data.demo ? '[DEMO] ' + a.line : a.line,
    a.label + ' · ' + display(a) + ' · ' + fmt(a.value) + unit(a),
    '',
    question(a) + ' #VibeAwards',
  ].join('\n')
}
function render() {
  clearTimeout(wait)
  clearTimeout(copyId)
  cancelAnimationFrame(anim)
  q('.quiz').classList.remove('opening')
  const s = ui.scene,
    a = award()
  stage.dataset.scene = String(s)
  zoom.hidden = true
  q('.invite-box').hidden = true
  copy.hidden = true
  copyBtn.textContent = t('复制配文', 'Copy caption')
  scenes.forEach((el, i) => (el.hidden = i !== s))
  q('.back').dataset.go = String(
    s === 3 ? (ui.fromOpen ? 0 : 2) : s === 2 && data.choices.length ? 1 : 0,
  )
  if (s === 1) all('[data-pick]').forEach((el) => el.classList.remove('picked'))
  if (s === 2) {
    q('.won .tag').textContent = a.label
    q('.won h2').textContent = display(a)
    q('.count b').textContent = fmt(a.value)
    q('.count span').textContent = a.unit
    q('.punch').textContent = a.line
    q('.pager span').textContent = ui.index + 1 + ' / ' + awards().length
    q('.verdict').textContent =
      a.id === 'phrase' && ui.guess !== null
        ? ui.guess === a.title
          ? t('猜中了！你果然很了解自己。', 'You got it! You know yourself well.')
          : t('你猜的是「' + ui.guess + '」', 'You picked “' + ui.guess + '”')
        : a.basis
  }
  if (s === 3) {
    picker.value = ui.index
    all('[data-ratio]').forEach((e, i) =>
      e.setAttribute('aria-pressed', String(i === Number(ui.vertical))),
    )
    q('.anon').setAttribute('aria-pressed', String(ui.anonymous))
    nick.hidden = ui.anonymous
    makePoster()
  }
  paint()
}
function go(s) {
  if (s === 1 && !data.choices.length) s = 2
  ui.fromOpen = s === 3 && ui.scene === 0
  if (s < 2) {
    ui.guess = null
    ui.index = 0
  }
  ui.scene = s
  q('details').open = false
  render()
  const a = award()
  q('.speak').textContent = [
    subtitle(),
    q('.quiz h2').textContent,
    a.label + '，' + a.title + '，' + a.value + unit(a),
    t('预览分享卡', 'Preview share cards'),
  ][s]
  if (s === 2 && !reduce()) {
    const start = performance.now(),
      num = q('.count b')
    const roll = (t) => {
      const pct = Math.min(1, Math.max(0, (t - start) / 820))
      num.textContent = fmt(Math.round(a.value * (1 - (1 - pct) ** 3)))
      if (pct < 1) anim = requestAnimationFrame(roll)
    }
    roll(start)
  }
}
function showOriginal() {
  scenes[3].hidden = true
  zoom.hidden = false
  paint()
  q('[data-action="close"]').focus({ preventScroll: true })
}
async function copyText() {
  const target = q('textarea')
  try {
    await navigator.clipboard.writeText(target.value)
    copyBtn.textContent = t('配文已复制', 'Copied!')
  } catch {
    copy.hidden = false
    target.focus()
    target.select()
    copyBtn.textContent = t('已选中，可手动复制', 'Selected. Copy manually.')
  }
  copyId = setTimeout(() => (copyBtn.textContent = t('复制配文', 'Copy caption')), 2600)
}
poster.addEventListener('click', showOriginal)
picker.addEventListener('change', () => {
  ui.index = Number(picker.value)
  render()
})
nick.addEventListener('input', makePoster)
root.addEventListener('click', async (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (b.classList.contains('tone')) {
    ui.roast = !ui.roast
    localize()
    render()
    return
  }
  if (d.action === 'invite') {
    const box = q('.invite-box')
    box.hidden = !box.hidden
    const c = data.challenge
    const payload = c.kind === 'phrase' ? ['p', ...c.ids, c.answer] : ['r', c.role]
    q('.invite-box input').value =
      'https://gdutxiaoxu.github.io/vibe-awards/guess.html#' +
      btoa([1, ui.lang, ...payload].join('.')).replace(/=+$/, '')
    q('[data-action="link"]').textContent = t('复制链接', 'Copy link')
    if (!box.hidden) box.scrollIntoView({ block: 'nearest' })
    return
  }
  if (d.action === 'link') {
    const url = q('.invite-box input')
    try {
      await navigator.clipboard.writeText(url.value)
      b.textContent = t('已复制', 'Copied!')
    } catch {
      url.select()
      b.textContent = t('已选中', 'Selected')
    }
    return
  }
  if (d.theme || b.classList.contains('lang')) {
    if (d.theme) ui.theme = d.theme
    else ui.lang = t('en', 'zh')
    localize()
    render()
    return
  }
  if (d.go !== undefined) {
    if (!zoom.hidden && b.classList.contains('back')) render()
    else go(Number(d.go))
    return
  }
  if (d.pick !== undefined) {
    if (q('.quiz').classList.contains('opening')) return
    ui.guess = data.choices[Number(d.pick)]
    q('.quiz').classList.add('opening')
    b.classList.add('picked')
    wait = setTimeout(() => go(2), reduce() ? 0 : 465)
    return
  }
  if (d.step !== undefined) {
    ui.index = (ui.index + Number(d.step) + awards().length) % awards().length
    go(2)
    return
  }
  if (d.action === 'save') {
    const link = document.createElement('a')
    link.download = 'vibe-' + data.year + '-' + award().id + (ui.vertical ? '-portrait' : '-x') + '.png'
    link.href = poster.src
    link.click()
    return
  }
  if (d.action === 'copy') {
    copyText()
    return
  }
  if (d.action === 'show') {
    showOriginal()
    return
  }
  if (d.action === 'close') {
    render()
    q('[data-action="show"]').focus({ preventScroll: true })
    return
  }
  if (d.ratio !== undefined) ui.vertical = d.ratio === '1'
  if (b.classList.contains('anon')) ui.anonymous = !ui.anonymous
  render()
})
root.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !zoom.hidden) render()
})
init()
