import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import { demo } from '../src/awards.js'
import { pageHTML } from '../src/render.js'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
await mkdir('.local', { recursive: true })
const dir = process.argv[2] ? resolve(process.argv[2]) : await mkdtemp(resolve('.local/browser-'))
if (!process.argv[2]) await writeFile(resolve(dir, 'index.html'), await pageHTML(demo(2026)))
const browser = await chromium.launch(
  process.env.VIBE_CHROME ? { executablePath: process.env.VIBE_CHROME } : { channel: 'chrome' },
)

try {
  for (const width of [320, 390, 1024]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' })
    page.setDefaultTimeout(3500)
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('request', (r) => {
      if (r.url().startsWith('http')) errors.push('Unexpected network request')
    })
    await page.goto(pathToFileURL(resolve(dir, 'index.html')).href)
    const snap = async (s) => {
      await page.screenshot({ path: resolve(dir, width + '-' + s + '.png'), fullPage: true })
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    }
    const click = (sel) => page.locator(sel).click()
    await snap('home')
    await click('.open .lead')
    await snap('quiz')
    await click('[data-pick="0"]')
    await page.waitForSelector('.won', { state: 'visible' })
    await snap('award')
    await click('[data-step="1"]')
    await click('.won .lead')
    await page.selectOption('select', '0')
    await page.waitForFunction(() => document.querySelector('.paper img').naturalWidth === 1200)
    await snap('share')
    await click('[data-ratio="1"]')
    await click('.anon')
    await page.fill('.identity input', 'Guest')
    await page.waitForFunction(() => document.querySelector('.paper img').naturalHeight === 1440)
    const originalLang = await page.locator('html').getAttribute('lang')
    await page.selectOption('select', '1')
    const metrics = await page.locator('.count b').textContent()
    const snapshots = new Set()
    for (const theme of ['velvet', 'aurora', 'arcade']) {
      await click('[data-theme="' + theme + '"]')
      for (let i = 0; i < 2; i++) {
        await click('.lang')
        const en = (await page.locator('html').getAttribute('lang')) === 'en'
        assert.equal(
          await page.locator('.open .lead b').textContent(),
          en ? 'Start the show' : '开启典礼',
        )
        assert.equal(await page.locator('select').inputValue(), '1')
        assert.equal(await page.locator('.identity input').inputValue(), 'Guest')
        assert.equal(await page.locator('[data-ratio="1"]').getAttribute('aria-pressed'), 'true')
        assert.equal(await page.locator('.count b').textContent(), metrics)
        assert.equal(await page.locator('#vibe26').getAttribute('data-look'), theme)
        assert.ok(
          await page
            .locator('textarea')
            .inputValue()
            .then((text) => text.includes(en ? 'Which award' : '拿了什么奖')),
        )
        await page.waitForFunction(() => document.querySelector('.paper img').naturalWidth === 1080)
        const result = await page.evaluate(() => [
          document.querySelector('.paper img').src.length,
          window.vibeMedia.movieFrame(5).length,
        ])
        snapshots.add(result.join('-'))
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      }
    }
    assert.equal(snapshots.size, 6)
    assert.equal(await page.locator('html').getAttribute('lang'), originalLang)
    const [download] = await Promise.all([page.waitForEvent('download'), click('[data-action="save"]')])
    assert.ok(download.suggestedFilename().endsWith('portrait.png'))
    assert.equal(await download.failure(), null)
    await click('[data-action="show"]')
    await page.keyboard.press('Escape')
    await click('.back')
    await click('.home')
    await click('.open .minor')
    await click('.back')
    assert.ok(await page.locator('.open').isVisible())
    assert.deepEqual(errors, [])
    await page.close()
    console.log('Passed at width', width)
  }
} finally {
  await browser.close()
}
