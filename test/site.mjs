import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdir, mkdtemp, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
const base = new URL(process.argv[2] || pathToFileURL(resolve('docs') + '/').href)
const browser = await chromium.launch(
  process.env.VIBE_CHROME ? { executablePath: process.env.VIBE_CHROME } : { channel: 'chrome' },
)
const errors = []
const templates = (await readdir('skills/vibe-awards/references/templates'))
  .map((name) => name.replace(/\.md$/, ''))
  .sort()
await mkdir('.local', { recursive: true })
const screenshots = await mkdtemp('.local/site5-')
console.log(screenshots)
try {
  for (const [width, locale] of [
    [320, 'en-US'],
    [360, 'zh-CN'],
    [800, 'zh-CN'],
    [1280, 'en-US'],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      locale,
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(base.protocol === 'file:' ? 6000 : 25000)
    page.on('pageerror', (e) => errors.push(e.message))
    const click = (sel) => page.locator(sel).click()
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (value) => {
            window.copiedPrompt = value
          },
        },
      })
    })
    await page.goto(new URL('index.html', base).href, { timeout: 20000 })
    await page.waitForFunction(() => Array.from(document.images).every((img) => img.naturalWidth > 0))
    await page.screenshot({ path: screenshots + '/' + width + '.png', fullPage: true })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    assert.equal(await page.locator('[data-mode="creative"]').getAttribute('aria-pressed'), 'true')
    assert.equal(await page.locator('#demo').getAttribute('href'), '#process')
    await click('#flip')
    assert.ok(await page.locator('#back').isVisible())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await click('#flip')
    await click('#make')
    assert.equal(new URL(page.url()).hash, '#templates')
    const ids = await page
      .locator('[data-brief]')
      .evaluateAll((buttons) => buttons.map((b) => b.dataset.brief))
    assert.deepEqual(ids.sort(), templates)
    assert.equal(templates.length, 8)
    const prompts = new Set()
    const excerpts = new Set()
    for (const id of ids) {
      await click('[data-brief="' + id + '"]')
      excerpts.add(await page.locator('#excerpt').textContent())
      for (const demo of [true, false]) {
        if (!demo) await click('#personal')
        const prompt = await page.locator('#request').textContent()
        assert.equal(prompt.includes('--demo'), demo)
        assert.ok(prompt.includes(await page.locator('#topic').textContent()))
        assert.equal(
          await page.locator('.scope [aria-pressed="true"]').getAttribute('id'),
          demo ? 'synthetic' : 'personal',
        )
        await click('#copy-brief')
        assert.equal(await page.evaluate(() => window.copiedPrompt), prompt)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
        prompts.add(prompt)
      }
      await click('#synthetic')
    }
    assert.equal(prompts.size, 16)
    assert.equal(excerpts.size, 8)
    await click('#personal')
    await click('#lang')
    assert.equal(
      await page.locator('[data-brief][aria-pressed="true"]').getAttribute('data-brief'),
      ids.at(-1),
    )
    const translated = await page.locator('#request').textContent()
    assert.ok(!prompts.has(translated) && !translated.includes('--demo'))
    await click('#lang')
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => {
        throw Error('clipboard unavailable')
      }
    })
    await click('#copy-brief')
    assert.equal(
      await page.evaluate(() => getSelection().toString()),
      await page.locator('#request').textContent(),
    )
    await click('#demo')
    for (const [i, value] of ['stats', 'search', 'context', 'vibe-awards'].entries()) {
      await click('[data-step="' + i + '"]')
      assert.ok((await page.locator('.example code').textContent()).includes(value))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    }
    await click('[data-mode="demo"]')
    await page.waitForFunction(() => document.querySelector('video').readyState >= 1)
    assert.equal(await page.locator('video').evaluate((v) => v.duration), 15)
    assert.match(await page.locator('#copy code').textContent(), /--demo.*--open/)
    await click('#lang')
    await click('#lang')
    const lang = locale.slice(0, 2)
    assert.equal(await page.locator('#demo').getAttribute('href'), 'demo-' + lang + '.html')
    await click('[data-mode="ai"]')
    assert.match(await page.locator('#copy code').textContent(), /--enhanced/)
    assert.equal(await page.locator('#demo').getAttribute('href'), 'ai-' + lang + '.html')
    await page.waitForFunction(() => document.querySelector('video').readyState >= 1)
    await click('#demo')
    await click('.open .library')
    assert.match(await page.locator('.edition').textContent(), /AI/)
    assert.match(await page.locator('.prize').textContent(), /谢幕前|Last Check/)
    assert.match(await page.locator('.evidence').textContent(), /414/)
    await click('.script-toggle')
    assert.equal(await page.locator('.script li').count(), 6)
    assert.match(await page.locator('.script li').nth(4).textContent(), /帮忙提交一下|Ship it/)
    await click('.catalog button:first-child')
    assert.ok(await page.locator('.won').isVisible())
    await page.goto(new URL('index.html', base).href)
    await click('[data-mode="demo"]')
    await click('#demo')
    await click('.open .library')
    assert.match(await page.locator('.edition').textContent(), /纯本地|Local/)
    await click('.review [data-go="0"]')
    await click('.open .lead')
    await click('[data-pick="0"]')
    await click('.won .lead')
    const first = await page.locator('textarea').inputValue()
    await click('.tone')
    assert.notEqual(await page.locator('textarea').inputValue(), first)
    await click('.tone')
    assert.equal(await page.locator('textarea').inputValue(), first)
    await click('.share .invite')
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
