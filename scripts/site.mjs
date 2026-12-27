import { personalize } from '../src/lines.js'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import { exportMedia } from '../src/render.js'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { demo, phrases } from '../src/awards.js'
import { present } from '../src/presentation.js'
import { roles } from '../src/spotlight.js'
import { pageHTML } from '../src/render.js'
import { chromium } from 'playwright-core'

const save = (name, value) => writeFile(new URL('../docs/' + name, import.meta.url), value)
const browser = await chromium.launch(
  process.env.VIBE_CHROME ? { executablePath: process.env.VIBE_CHROME } : { channel: 'chrome' },
)
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  // No local transcript or report paths are accepted here.
  for (const lang of ['zh', 'en']) {
    const base = demo(2026, lang)
    for (const enhanced of [false, true]) {
      const id = (enhanced ? 'ai-' : 'demo-') + lang
      const html = await pageHTML(
        present(base, { lang, theme: 'velvet', ...(await personalize(base, { enhanced, lang })) }),
      )
      await save(id + '.html', html)
      await page.goto('about:blank')
      await page.setContent(html)
      for (const [idx, theme] of ['velvet', 'aurora', 'arcade'].entries()) {
        await page.click('[data-theme="' + theme + '"]')
        const jpg = await page.evaluate(async (i) => {
          const canvas = document.createElement('canvas'),
            c = canvas.getContext('2d')
          canvas.width = 900
          canvas.height = 472
          const img = new Image()
          img.src = window.vibeMedia.poster(i, false)
          await img.decode()
          c.drawImage(img, 0, 0, 900, 472)
          return canvas.toDataURL('image/jpeg', 0.91)
        }, idx)
        await save(id + '-' + theme + '.jpg', Buffer.from(jpg.split(',')[1], 'base64'))
      }
      if (process.argv.includes('--films')) {
        await mkdir('.local', { recursive: true })
        const dir = await mkdtemp('.local/trailer-')
        await writeFile(dir + '/index.html', html)
        await exportMedia(dir, 15)
        await promisify(execFile)('ffmpeg', [
          '-v',
          'error',
          '-y',
          '-i',
          dir + '/awards.mp4',
          '-vf',
          'scale=450:800',
          '-an',
          '-crf',
          '24',
          '-movflags',
          '+faststart',
          fileURLToPath(new URL('../docs/' + id + '.mp4', import.meta.url)),
        ])
        if (enhanced)
          await promisify(execFile)('ffmpeg', [
            '-v',
            'error',
            '-y',
            '-i',
            fileURLToPath(new URL('../docs/' + id + '.mp4', import.meta.url)),
            '-vf',
            'fps=6,scale=252:448:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer',
            fileURLToPath(new URL('../docs/preview-' + lang + '.gif', import.meta.url)),
          ])
      }
    }
  }
} finally {
  await browser.close()
}
await save(
  'dictionary.js',
  'const phrases=' +
    JSON.stringify(phrases.map(([p]) => p)) +
    ';\nconst roles=' +
    JSON.stringify(
      Object.fromEntries(Object.entries(roles).map(([id, labels]) => [id, labels.slice(0, 2)])),
    ) +
    ';\n',
)
await save('.nojekyll', '')
