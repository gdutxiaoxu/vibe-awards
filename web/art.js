const root = document.getElementById('vibe26'),
  q = (s) => root.querySelector(s),
  all = (s) => [...root.querySelectorAll(s)]
const cup = q('.cup'),
  stage = q('.theater'),
  lights = q('.lights'),
  scenes = all('.scene')

const tau = Math.PI * 2
function seedRandom(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function ramp(g, stops) {
  stops.forEach((s, i) =>
    Array.isArray(s) ? g.addColorStop(...s) : g.addColorStop(i / (stops.length - 1), s),
  )
  return g
}
function glow(c, x, y, r, tone) {
  const g = ramp(c.createRadialGradient(x, y, 0, x, y, r), [tone, 'rgba(255,158,43,0)'])
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function star(c, x, y, r) {
  c.save()
  c.translate(x, y)
  glow(c, 0, 0, r * 1.9, '#ffb53caf')
  c.scale(r, r)
  c.fillStyle = '#fffee6'
  c.fill(new Path2D('M0 -1 Q.027 -.045 .86 0 Q.027 .045 0 1 Q-.027 .045 -.86 0 Q-.027 -.045 0 -1'))
  c.restore()
}
function makeCup() {
  const c = cup.getContext('2d')
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 490, 480)
  const grad = (x, x2, colors) => ramp(c.createLinearGradient(x, 0, x2, 0), colors)
  const down = (y, y2, colors) => ramp(c.createLinearGradient(0, y, 0, y2), colors)
  const metal = [
    '#714011',
    '#ffda77',
    '#fff6c7',
    '#dc8f2d',
    '#6b340b',
    '#c58221',
    '#ffdf7f',
    '#fffbcf',
    '#e69c34',
    '#894010',
    '#341802',
    '#ffd768',
  ]
  const dark = [
    '#090707',
    '#704b30',
    '#36221a',
    '#15100e',
    '#080606',
    '#020203',
    '#140e0c',
    '#573621',
    '#0c0604',
  ]
  const gold = (lo, hi) => grad(lo, hi, metal)
  function draw(d, fill, line, width = 1) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (line) {
      c.strokeStyle = line
      c.lineWidth = width
      c.stroke(p)
    }
  }
  function oval(x, y, rx, ry, fill, stroke, w = 1) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, 0, 0, tau)
    c.fillStyle = fill
    c.fill()
    if (stroke) {
      c.lineWidth = w
      c.strokeStyle = stroke
      c.stroke()
    }
  }
  function band(y, rx, ry, h, paint, edge) {
    const left = 245 - rx,
      right = 245 + rx
    draw(
      'M' + left + ' ' + y + 'v' + h + 'a' + rx + ' ' + ry + ' 0 0 0 ' + 2 * rx + ' 0v-' + h + 'Z',
      paint,
    )
    oval(245, y, rx, ry, edge || paint, '#ffdf945c', 1.2)
  }
  oval(245, 435, 133, 15, '#0008')
  band(418, 111, 16, 11, grad(134, 356, dark), '#6b3b12')
  band(415, 111, 16, 5, gold(134, 356))
  band(406, 107, 16, 9, grad(138, 352, dark), '#55341a')
  draw('M151 365L141 406C142 424 350 427 349 406L339 365Z', grad(142, 349, dark), '#ffdc6c61')
  band(362, 94, 13, 5, gold(151, 339), '#301609')
  band(359, 91, 13, 3, grad(154, 336, dark), '#856036')
  draw(
    'M190 382Q245 388 300 382V410Q245 416 190 410Z',
    grad(190, 300, ['#a76317', '#ffda7c', '#fff7b9', '#bd7925']),
    '#f7c469',
    1.5,
  )
  for (const x of [196, 294]) oval(x, 397, 1.6, 1.6, '#8f5608', '#fff4a3')
  c.fillStyle = '#3d1b06'
  c.font = 'bold 13px Georgia'
  c.textAlign = 'center'
  c.fillText(String(data.year).split('').join('  '), 245, 402)
  band(351, 77, 12, 8, gold(168, 322), '#945212')
  band(348, 75, 11, 4, gold(170, 320))
  draw(
    'M221 261C226 309 211 336 175 346Q164 351 186 355Q245 365 304 355Q326 351 315 346C279 336 264 309 269 261Z',
    gold(187, 303),
    '#fff1b79c',
    1.2,
  )
  draw('M220 271C225 306 214 329 185 343Q228 329 232 273Z', '#ffebad9e')
  draw('M260 270Q257 331 302 343Q269 321 270 264Z', '#7f38068c')
  band(275, 31, 6, 6, gold(214, 276))
  oval(245, 263, 42, 18, gold(202, 288))
  band(252, 47, 8, 6, gold(198, 292))
  for (let side = 0; side < 2; side++) {
    c.save()
    if (side) {
      c.translate(490, 0)
      c.scale(-1, 1)
    }
    c.lineCap = 'round'
    const handle =
      'M134 108C118 102 104 76 74 85C36 97 55 156 94 183C120 201 151 201 163 218C177 239 146 247 143 227'
    for (const [w, dy, p] of [
      [23, 1, '#4e2508'],
      [21, 0, gold(43, 154)],
      [15, -2, down(76, 228, ['#fff2a9', '#ab610d', '#ffce56', '#733711', '#ffc259', '#753401'])],
      [6, -6, down(75, 230, ['#fffdd7', '#ffc64b', '#fffeda', '#fdbd48', '#ffffd2'])],
      [2, -8, '#fff8c781'],
    ]) {
      c.save()
      c.translate(0, dy)
      draw(handle, null, p, w)
      c.restore()
    }
    oval(
      144,
      227,
      12,
      12,
      ramp(c.createRadialGradient(140, 221, 0, 143, 226, 14), [
        '#ffffbe',
        '#faca60',
        '#8a3c00',
        '#e2942a',
      ]),
    )
    c.restore()
  }
  const bowl = 'M113 66C116 170 147 230 215 253Q245 263 275 253C343 230 374 170 377 66Z'
  draw(
    bowl,
    grad(113, 377, [
      [0, '#421b01'],
      [0.025, '#e5992b'],
      [0.065, '#fff596'],
      [0.12, '#ae5d0c'],
      [0.18, '#5f2b05'],
      [0.25, '#c57616'],
      [0.36, '#f3ab38'],
      [0.57, '#ffe292'],
      [0.69, '#ffefb8'],
      [0.78, '#e69b30'],
      [0.85, '#632601'],
      [0.9, '#240e02'],
      [0.965, '#f5b534'],
      [1, '#fff3a4'],
    ]),
    '#ffe6a8',
    1.4,
  )
  c.save()
  c.clip(new Path2D(bowl))
  draw('M138 73Q140 197 209 246Q149 198 177 70Z', down(80, 233, ['#fffac0', '#fff69400', '#ffdb7b90']))
  draw('M334 70Q334 187 286 251Q355 208 361 65Z', down(62, 239, ['#4b220632', '#2108008a', '#ffe39399']))
  draw('M96 107Q249 208 391 102V28H98Z', down(81, 154, ['#fffedf34', '#fffde400']))
  draw(
    'M126 144Q251 307 369 138L345 269H144Z',
    down(172, 260, ['#58290000', '#4d170482', '#592503e0', '#fffdb4']),
  )
  draw('M119 116Q147 231 239 254Q134 207 130 86Z', '#fffcca8d')
  draw('M315 86Q308 198 267 238Q320 193 328 78Z', '#ffefae52')
  draw('M105 71Q239 115 387 72', null, '#8c460c', 6)
  draw('M105 77Q239 122 387 78', null, '#fff1a8', 2)
  c.restore()
  band(64, 136, 22, 9, gold(109, 381))
  oval(245, 62, 137, 23, gold(108, 382), '#ffedaf', 2)
  oval(
    245,
    62,
    129,
    17,
    grad(115, 373, [
      '#472000',
      '#af600e',
      '#e59624',
      '#6e3102',
      '#351601',
      '#a35001',
      '#ffe585',
      '#b06414',
    ]),
    '#6e3808',
    2,
  )
  draw('M136 70Q224 41 353 71Q283 89 136 70Z', down(52, 76, ['#2a0900', '#ffa92863']))
  draw('M111 64C120 87 338 96 379 65', null, '#fff4c5', 2)
  c.save()
  c.translate(245, 162)
  for (const mirror of [1, -1]) {
    c.save()
    c.scale(mirror, 1)
    draw('M-4 47Q-65 39 -62 -28', null, '#743207', 1.5)
    for (let i = 0; i < 8; i++) {
      const t = i / 8,
        a = -0.1 + t * 1.35
      c.save()
      c.translate(-62 * Math.cos(a), -16 + 63 * Math.sin(a))
      c.rotate(a * -1.02)
      draw('M0 1Q-12 -7 -10 -18Q0 -12 0 1M0 0Q1 -13 8 -16Q10 -8 0 0', '#743607')
      c.restore()
    }
    c.restore()
  }
  c.lineJoin = 'miter'
  for (const [y, col] of [
    [2, '#fff6a4'],
    [0, '#5e2800'],
  ]) {
    c.save()
    c.translate(0, y)
    draw('M-27 -19L-7 -2L-27 15M0 16H27', null, col, 8)
    c.restore()
  }
  c.restore()
  star(c, 148, 51, 33)
  star(c, 327, 216, 17)
  star(c, 197, 360, 12)
  customizeCup(c)
  const mini = q('.mini').getContext('2d')
  mini.clearRect(0, 0, cup.width, cup.height)
  mini.drawImage(cup, 0, 0)
}
function backdrop(c, w, h, x, y, r, show) {
  if (ui.theme !== 'velvet') return modernStage(c, w, h, x, y, r, show)
  const rand = seedRandom(227)
  c.fillStyle = '#0e0609'
  c.fillRect(0, 0, w, h)
  const silk = ['#220406', '#6b0f18', '#210202', '#48080e', '#110509', '#410808', '#1d0305', '#0d0707']
  for (let side = 0; side < 2; side++) {
    c.save()
    if (side) {
      c.translate(w, 0)
      c.scale(-1, 1)
    }
    c.fillStyle = ramp(c.createLinearGradient(0, 0, w * 0.28, h * 0.115), silk)
    c.fill(new Path2D('M0 0H' + w * 0.39 + 'Q' + w * 0.17 + ' ' + h * 0.46 + ' 0 ' + h * 0.79 + 'Z'))
    c.restore()
  }
  c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, h), [
    '#0703092b',
    '#0d060772',
    '#0d060700',
    '#070306c4',
  ])
  c.fillRect(0, 0, w, h)
  const ground = y + r * 0.82
  glow(c, x, y, r * 1.48, '#bd572595')
  if (show) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 43; i++) {
      const a = rand() * tau,
        dr = 0.08 * rand(),
        L = r * (0.87 + rand() * 1.7)
      c.fillStyle = ramp(c.createRadialGradient(x, y, 0, x, y, L), ['#fcc35a12', '#e9943000'])
      c.beginPath()
      c.moveTo(x, y)
      c.arc(x, y, L, a, a + dr)
      c.fill()
    }
    c.restore()
    for (const sign of [-1, 1]) {
      const sx = x + sign * r * 1.55
      c.save()
      c.translate(sx, -h * 0.05)
      c.rotate(Math.atan2(sx - x, ground + h * 0.05))
      const len = Math.hypot(sx - x, ground + h * 0.05)
      for (let k = 1; k < 20; k++) {
        c.fillStyle = ramp(c.createLinearGradient(0, 0, 0, len), ['#ffdf9310', '#ffde9106', '#fde18600'])
        c.beginPath()
        c.moveTo(-r * 0.05, 0)
        c.lineTo(r * 0.05, 0)
        c.lineTo(k * r * 0.035, len)
        c.lineTo(-k * r * 0.035, len)
        c.fill()
      }
      c.restore()
    }
    c.save()
    c.translate(x, ground)
    c.scale(1, 0.13)
    glow(c, 0, 0, r * 1.88, '#ea9b4299')
    for (const [d, opacity] of [
      [1.43, 0.2],
      [1.29, 0.38],
      [1.24, 0.65],
      [1.03, 0.29],
    ]) {
      c.beginPath()
      c.arc(0, 0, r * d, 0, tau)
      c.strokeStyle = 'rgba(255,204,114,' + opacity + ')'
      c.lineWidth = r * 0.01
      c.stroke()
    }
    c.restore()
  }

  for (let i = 0; i < 580; i++) {
    const a = rand() * tau,
      rr = (0.4 + 1.55 * rand()) * r
    const dx = Math.cos(a) * rr,
      dy = Math.sin(a) * rr * 0.8
    if (Math.abs(dx) < 0.85 * r && dy < -0.78 * r) continue
    c.save()
    c.translate(x + dx, y + dy)
    c.rotate(rand() * tau)
    c.globalAlpha = (0.2 + rand() * 0.77) * (show ? 1 : 0.44)
    const s = r * (i < 46 ? 0.019 + 0.012 * rand() : 0.0015 + 0.007 * rand())
    c.fillStyle = i % 3 === 0 ? '#ffd475' : '#e6aa54'
    c.fillRect(-s / 2, -s / 2, s, i < 46 ? 2.4 * s : s)
    c.restore()
  }
  if (show)
    for (const [dx, dy, size] of [
      [-1.18, -0.49, 0.09],
      [1.12, 0.17, 0.11],
      [-0.87, 0.31, 0.048],
      [0.92, -0.69, 0.057],
      [-1.32, 0.65, 0.032],
    ])
      star(c, x + dx * r, y + dy * r, r * size)
}
function paint() {
  const w = stage.clientWidth,
    h = stage.clientHeight
  if (!w || !h) return
  lights.width = w * 2
  lights.height = h * 2
  const c = lights.getContext('2d')
  c.scale(2, 2)
  const hero = scenes[ui.scene].querySelector('.hero')
  const r = hero ? hero.offsetHeight / 2 : Math.min(w * 0.36, 176)
  const y = hero ? scenes[ui.scene].offsetTop + hero.offsetTop + r : h * 0.44
  backdrop(c, w, h, w * 0.5, y, r, !!hero)
}
