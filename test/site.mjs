import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
const base = new URL(process.argv[2] || pathToFileURL(resolve('docs') + '/').href)
const browser = await chromium.launch(
  process.env.VIBE_CHROME ? { executablePath: process.env.VIBE_CHROME } : { channel: 'chrome' },
)
const errors = []
await mkdir('.local', { recursive: true })
try {
  for (const [width, locale] of [
    [360, 'zh-CN'],
    [1280, 'en-US'],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      locale,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(6000)
    page.on('pageerror', (e) => errors.push(e.message))
    const click = (sel) => page.locator(sel).click()
    await page.goto(new URL('index.html', base).href, { timeout: 20000 })
    await page.waitForFunction(() => document.querySelector('aside img')?.naturalWidth > 0)
    await page.screenshot({ path: '.local/site-' + width + '.png', fullPage: true })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await click('#demo')
    await click('.open .lead')
    await click('[data-pick="0"]')
    await click('.won .lead')
    const first = await page.locator('textarea').inputValue()
    await click('.tone')
    assert.notEqual(await page.locator('textarea').inputValue(), first)
    await click('.tone')
    assert.equal(await page.locator('textarea').inputValue(), first)
    await click('.invite')
    const link = new URL(await page.locator('.invite-box input').inputValue())
    assert.equal(link.origin, 'https://gdutxiaoxu.github.io')
    const parts = Buffer.from(link.hash.slice(1), 'base64').toString().split('.')
    assert.equal(parts.length, 8)
    assert.equal(parts[2], 'p')
    const guess = new URL('guess.html' + link.hash, base)
    await page.goto(guess.href)
    await page
      .locator('.answers button')
      .nth(Number(parts.at(-1)))
      .click()
    assert.match(await page.locator('p').innerText(), /猜中了|You got it/)
    await page.goto(new URL('guess.html#' + btoa('1.en.r.test'), base).href)
    await page.waitForSelector('.answers button')
    assert.equal(await page.locator('.answers button').count(), 4)
    await page.goto(new URL('guess.html#bad', base).href)
    await page.waitForSelector('h1:has-text("Invalid challenge")')
    await page.close()
    console.log('Site OK', width, locale)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
