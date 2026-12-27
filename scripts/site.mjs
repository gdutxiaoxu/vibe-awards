import { writeFile } from 'node:fs/promises'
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
    const html = await pageHTML(
      present(demo(2026, lang), { lang, theme: lang === 'zh' ? 'aurora' : 'velvet' }),
    )
    await save('demo-' + lang + '.html', html)
    await page.setContent(html)
    if (lang === 'en') {
      const img = await page.evaluate(() => document.querySelector('.cup').toDataURL())
      await save('cup.png', Buffer.from(img.split(',')[1], 'base64'))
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
