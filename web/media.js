const serif = '"Songti SC","STSong","Noto Serif CJK SC",serif',
  latin = 'Georgia,"Times New Roman",serif'
const display = (a) => (a.id === 'phrase' ? '“' + a.title + '”' : a.title)
const question = (a) =>
  a.id === 'phrase'
    ? t('你对 AI 说得最多的是哪句？', 'What do you say to AI most often?')
    : t('今年，你和 AI 拿了什么奖？', 'Which award would you win?')
function sheet(w, h) {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const c = cv.getContext('2d')
  function line(text, x, y, font, fill, limit = w - 114, align = 'center') {
    if (ui.theme === 'arcade') font = font.replace(serif, 'monospace').replace(latin, 'monospace')
    c.font = font
    c.textAlign = align
    c.fillStyle = fill
    c.fillText(text, x, y, limit)
  }
  function foil(y, size) {
    return ramp(c.createLinearGradient(0, y - size, 0, y + 4), palette().foil)
  }
  function caption(text, x, y, size, color, limit = w - 114, align = 'center') {
    const font = 'bold ' + size + 'px ' + (ui.theme === 'arcade' ? 'monospace' : serif)
    c.font = font
    if (c.measureText(text).width < limit * 1.23) return line(text, x, y, font, color, limit, align)
    const parts = ui.lang === 'en' ? text.split(' ') : Array.from(text)
    const joiner = ui.lang === 'en' ? ' ' : ''
    const at = Math.floor(parts.length / 2)
    if (!at) return line(text, x, y, font, color, limit, align)
    const split = /^[，。！？”]/.test(parts[at]) ? at + 1 : at
    const pair = [parts.slice(0, split).join(joiner), parts.slice(split).join(joiner)]
    for (const [i, part] of pair.entries())
      line(
        part,
        x,
        y + (i - 0.5) * size,
        'bold ' + Math.floor(size * 0.84) + 'px ' + serif,
        color,
        limit,
        align,
      )
  }
  return { cv, c, line, foil, caption }
}
function posterCanvas(index, vertical, nick = '') {
  const { accent: gold, light: cream } = palette()
  const award = awards()[index],
    w = vertical ? 1080 : 1200,
    h = vertical ? 1440 : 630
  const { cv, c, line, foil, caption } = sheet(w, h)
  const cx = vertical ? 540 : 926,
    cy = vertical ? 450 : 303,
    size = vertical ? 642 : 500
  const label = (nick ? nick + t('的', ' · ') : '') + award.label,
    brand = 'VIBE  AWARDS    ✦    ' + data.year + (data.demo ? '  ·  DEMO' : '')
  backdrop(c, w, h, cx, cy, size / 2, true)
  c.drawImage(cup, cx - size * 0.51, cy - size * 0.5, size * 1.02, size)
  c.strokeStyle = gold + '77'
  c.lineWidth = 1.6
  c.strokeRect(19, 19, w - 38, h - 38)
  for (const x of [19, w - 19]) for (const y of [19, h - 19]) star(c, x, y, 15)
  if (!vertical) {
    c.fillStyle = ramp(
      c.createLinearGradient(0, 0, 730, 0),
      ['91', 'ea', '00'].map((alpha) => palette().shade + alpha),
    )
    c.fillRect(0, 0, 730, h)
    const left = (t, x, y, font, color, width = 620) => line(t, x, y, font, color, width, 'left')
    left(brand, 70, 87, 'italic 30px ' + latin, gold)
    left(label, 70, 180, '500 32px ' + serif, gold)
    left(
      display(award),
      award.id === 'phrase' && /[一-龥]/u.test(award.title) ? 35 : 68,
      290,
      'bold 87px ' + serif,
      foil(290, 87),
      660,
    )
    left(award.value, 64, 443, 'italic 156px ' + latin, foil(443, 147), 420)
    const end = 64 + Math.min(420, c.measureText(award.value).width)
    left(award.unit, end + 22, 440, 'bold 43px ' + serif, gold, Math.min(195, 677 - end))
    caption(award.line, 70, 518, 38, cream, 640, 'left')
    left(question(award), 70, 583, '26px sans-serif', gold)
    line('#VibeAwards', 1120, 583, 'italic 30px ' + latin, gold, 340, 'right')
  } else {
    line(brand, 540, 116, 'italic 48px ' + latin, gold)
    line('—    ' + label + '    —', 540, 796, '500 44px ' + serif, gold)
    line(display(award), 540, 944, 'bold 120px ' + serif, foil(944, 120))
    line(award.value, 500, 1140, 'italic 208px ' + latin, foil(1140, 208), 675)
    line(
      award.unit,
      532 + Math.min(675, c.measureText(award.value).width) / 2,
      1135,
      'bold 56px ' + serif,
      gold,
      175,
      'left',
    )
    caption(award.line, 540, 1252, 56, cream)
    line(question(award) + '    #VibeAwards', 540, 1365, '36px sans-serif', gold)
  }
  return cv
}

// Render by frame number rather than wall clock so a slow computer cannot drop frames.
const movie = sheet(1080, 1920)
function movieFrame(seconds) {
  const { accent: gold, light: cream } = palette()
  const { c, cv, line, foil } = movie
  const fade = (x) => Math.max(0, Math.min(1, x))
  const ease = (x) => 1 - (1 - fade(x)) ** 3
  const story = data.film === 30
  const beat = Math.min(5, Math.floor(seconds / 5))
  const chapter = story
    ? [0, 1, 2, 3, 1, 3][beat]
    : seconds < 3
      ? 0
      : seconds < 7
        ? 1
        : seconds < 11
          ? 2
          : 3
  const local = story ? seconds % 5 : seconds - [0, 3, 7, 11][chapter]
  const script = data.stories[ui.lang].script
  const list = awards()
  const focus =
    beat === 1
      ? list.find((x) => x.id === 'persona')
      : beat === 2
        ? list.find((x) => x.id === data.stories[ui.lang].focus)
        : list[0]
  const a = story ? focus || list[0] : list[chapter === 2 ? 1 : 0] || list[0]
  const entrance = ease(local / 0.84)
  const y = 752 + Math.sin(seconds * 2) * 12
  backdrop(c, 1080, 1920, 540, y, 445, true)
  c.save()
  c.globalAlpha = fade(local * 3 + 0.14) * fade(((story ? 5 : chapter === 0 ? 3 : 4) - local) * 5)
  line(
    'VIBE  AWARDS   ✦   ' + data.year + (data.demo ? '   DEMO' : ''),
    540,
    213,
    'italic 66px ' + latin,
    gold,
  )
  const scale = (0.8 + 0.2 * entrance) * (0.96 + 0.04 * Math.sin(seconds))
  c.save()
  c.translate(540, y + 85 * (1 - entrance))
  c.scale(scale, scale)
  c.drawImage(cup, -459, -450, 918, 900)
  c.restore()
  if (chapter === 0) {
    line(subtitle(), 540, 1360, 'bold 83px ' + serif, foil(1360, 83))
    if (story) {
      movie.caption(script[beat], 540, 1530, 60, cream)
      line(invitation(), 540, 1700, '500 46px ' + serif, gold)
    } else line(invitation(), 540, 1510, '500 55px ' + serif, cream)
  } else if (chapter === 3) {
    movie.caption(story ? script[beat] : a.line, 540, 1350, 72, gold)
    line(story && beat === 3 ? '✦  ·  ·  ·  ✦' : question(a), 540, 1510, '500 65px ' + serif, cream)
    line('#VibeAwards', 540, 1710, 'italic 55px ' + latin, gold)
  } else {
    line('—   ' + a.label + '   —', 540, 1250, '500 52px ' + serif, gold)
    line(display(a), 540, 1410 + 60 * (1 - entrance), 'bold 115px ' + serif, foil(1410, 115))
    line(
      Math.round(a.value * ease((local - 0.3) / 1.05)) + ' ' + a.unit,
      540,
      1620,
      'bold 146px ' + serif,
      foil(1620, 146),
    )
    movie.caption(story ? script[beat] : a.line, 540, 1760, 55, cream)
  }
  c.restore()
  const rand = seedRandom(52)
  for (let i = 0; i < 68; i++) {
    const x = rand() * 1080,
      dy = (rand() * 1920 + seconds * (65 + rand() * 94)) % 1920
    c.save()
    c.translate(x + 32 * Math.sin(seconds + i), dy)
    c.rotate(seconds * 1.8 + i)
    c.fillStyle = i % 2 ? gold + '9a' : cream + '80'
    c.fillRect(-3, -8, 6, 16)
    c.restore()
  }
  return cv.toDataURL('image/jpeg', 0.94)
}
window.vibeMedia = { poster: (index, vertical) => posterCanvas(index, vertical).toDataURL(), movieFrame }
