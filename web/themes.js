const palettes = {
  velvet: {
    accent: '#f7d792',
    light: '#fff1d5',
    foil: ['#fff6ce', '#ffe5a4', '#e0a049'],
    shade: '#100708',
    names: ['酒红剧院', 'Velvet'],
  },
  aurora: {
    accent: '#8df8f0',
    light: '#e8fbff',
    foil: ['#f8ffff', '#b0f8ff', '#62bcff'],
    shade: '#040e24',
    names: ['极光之夜', 'Aurora'],
  },
  arcade: {
    accent: '#ff9ac9',
    light: '#fff1f7',
    foil: ['#fff3b5', '#ffac8d', '#ff609e'],
    shade: '#150829',
    names: ['霓虹街机', 'Arcade'],
  },
}
const palette = () => palettes[ui.theme]
function customizeCup(c) {
  if (ui.theme === 'velvet') return
  if (ui.theme === 'arcade') {
    c.clearRect(0, 0, 490, 480)
    c.save()
    c.translate(245, 24)
    c.scale(13, 13)
    const ink = '#200f44',
      berry = '#ca287c',
      peach = '#ff9978',
      lime = '#ffed96',
      ice = '#57fff0'
    const rect = (x, y, w, h, fill) => {
      c.fillStyle = fill
      c.fillRect(x, y, w, h)
    }
    for (const sign of [-1, 1]) {
      c.save()
      c.scale(sign, 1)
      rect(6, 4, 9, 2, peach)
      rect(13, 6, 2, 5, peach)
      rect(12, 11, 2, 2, peach)
      rect(10, 13, 3, 2, berry)
      rect(6, 15, 5, 2, berry)
      rect(11, 4, 3, 1, lime)
      rect(14, 6, 1, 4, lime)
      c.restore()
    }
    rect(-2, 18, 4, 9, berry)
    rect(-2, 20, 2, 6, peach)
    rect(-4, 25, 8, 2, peach)
    rect(-7, 27, 14, 2, ice)
    rect(-8, 29, 16, 3, ink)
    rect(-8, 31, 16, 1, '#814bff')
    rect(-9, 2, 18, 12, berry)
    rect(-8, 14, 16, 2, berry)
    rect(-7, 16, 14, 2, berry)
    rect(-5, 18, 10, 2, berry)
    rect(-9, 2, 15, 11, peach)
    rect(-8, 13, 13, 2, peach)
    rect(-7, 15, 10, 2, peach)
    rect(-8, 4, 2, 8, lime)
    rect(-7, 12, 2, 2, lime)
    rect(-10, 1, 20, 3, '#fc617c')
    rect(-10, 1, 20, 1, lime)
    rect(-10, 2, 14, 1, '#ffd781')
    for (let i = 0; i < 5; i++) rect(-4 + Math.min(i, 4 - i), 7 + i, 2, 1, ink)
    rect(0, 11, 4, 1, ink)
    rect(-4, 29, 8, 1, ice)
    c.restore()
    return
  }
  // Use the same metallic highlights for a silver trophy under cool stage lights.
  const image = c.getImageData(0, 0, cup.width, cup.height)
  const px = image.data
  for (let i = 0; i < px.length; i += 4) {
    const v = (px[i] * 0.32 + px[i + 1] * 0.58 + px[i + 2] * 0.1) / 255
    px[i] = 255 * v ** 1.65
    px[i + 1] = 263 * v
    px[i + 2] = 295 * v ** 0.74
  }
  c.putImageData(image, 0, 0)
}
function modernStage(c, w, h, x, y, r, show) {
  const aurora = ui.theme === 'aurora'
  const rnd = seedRandom(141)
  c.save()
  c.fillStyle = ramp(
    c.createLinearGradient(0, 0, 0, h),
    aurora ? ['#091531', '#0e2753', '#020921'] : ['#120523', '#32104b', '#150820'],
  )
  c.fillRect(0, 0, w, h)
  const floor = y + 0.82 * r
  if (aurora) {
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(x + r * (i - 1), y - r * 0.28)
      c.rotate(-0.65 + i * 0.7)
      c.scale(1.85, 0.48)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.72)
      c.fillStyle = ramp(g, [
        [0, ['#5368ff91', '#00ffe478', '#728fff82'][i]],
        [0.62, '#385de425'],
        [1, '#0278fa00'],
      ])
      c.fillRect(-2 * r, -2 * r, 4 * r, 4 * r)
      c.restore()
    }
    if (show) {
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.ellipse(x, y, r * (1.22 + i * 0.13), r * 0.35, (i - 1) * 0.42, 0, tau)
        c.strokeStyle = '#9efffa69'
        c.lineWidth = r * 0.005
        c.stroke()
      }
      for (let i = 0; i < 5; i++) {
        c.beginPath()
        c.ellipse(x, floor, r * (0.7 + i * 0.14), r * (0.06 + i * 0.018), 0, 0, tau)
        c.strokeStyle = i === 1 ? '#7cffff' : '#75dcff5c'
        c.stroke()
      }
    }
  } else {
    if (show) {
      const radius = 0.9 * r
      c.save()
      c.beginPath()
      c.arc(x, y, radius, 0, tau)
      c.clip()
      c.fillStyle = ramp(c.createLinearGradient(0, y - radius, 0, y + radius), [
        '#ffb167',
        '#fa447d',
        '#632cba',
      ])
      for (let i = 0; i < 24; i++)
        c.fillRect(
          x - radius,
          y - radius + (i * radius) / 12,
          radius * 2,
          (radius / 12) * (1.03 - i * 0.029),
        )
      c.restore()
    }
    const bottom = Math.min(h, floor + r * 0.62)
    c.strokeStyle = ramp(c.createLinearGradient(0, floor, 0, bottom), ['#ff56c9ad', '#6b43fd00'])
    c.lineWidth = r * 0.008
    c.beginPath()
    for (let i = -14; i <= 14; i++) {
      c.moveTo(x + i * 0.21 * r, floor)
      c.lineTo(x + i * 0.65 * r, bottom)
    }
    for (let i = 0; i < 9; i++) {
      const dy = floor + (bottom - floor) * (i / 9) ** 1.65
      c.moveTo(0, dy)
      c.lineTo(w, dy)
    }
    c.stroke()
  }
  for (let i = 0; i < 270; i++) {
    const dx = rnd() * w,
      dy = rnd() * h,
      s = r * (0.002 + rnd() * 0.007)
    c.fillStyle = i % 2 ? '#dbebff' : '#90fffc'
    c.globalAlpha = 0.14 + rnd() * 0.58
    c.fillRect(dx, dy, s, s)
    if (i % 18 === 0 && Math.abs(dy - y) < 0.9 * r) {
      c.fillRect(dx - 4 * s, dy, 9 * s, s)
      c.fillRect(dx, dy - 4 * s, s, 9 * s)
    }
  }
  c.restore()
}
function applyTheme() {
  const colors = palette()
  root.dataset.look = ui.theme
  document.documentElement.dataset.look = ui.theme
  for (const prop of ['accent', 'light', 'shade']) root.style.setProperty('--' + prop, colors[prop])
  for (const b of all('[data-theme]')) {
    b.setAttribute('aria-pressed', String(ui.theme === b.dataset.theme))
    b.title = palettes[b.dataset.theme].names[ui.lang === 'en' ? 1 : 0]
    b.setAttribute('aria-label', b.title)
  }
  makeCup()
}
