import { present } from './presentation.js'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import { once } from 'node:events'

const asset = (name) => readFile(new URL('../web/' + name, import.meta.url), 'utf8')
export async function pageHTML(report) {
  if (!report.alternate) report = present(report)
  const [css, body, ...scripts] = await Promise.all(
    ['stage.css', 'stage.html', 'art.js', 'themes.js', 'locale.js', 'media.js', 'controller.js'].map(
      asset,
    ),
  )
  const json = JSON.stringify(report).replaceAll('<', '\\u003c')
  return (
    '<!doctype html><html lang="' +
    (report.lang === 'en' ? 'en' : 'zh-CN') +
    '" ><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; base-uri \'none\'; form-action \'none\'"><title>Vibe Awards · ' +
    report.year +
    '</title><style>' +
    css +
    '</style></head><body>' +
    body +
    '<script>(()=>{const data=' +
    json +
    ';\n' +
    scripts.join('\n') +
    '\n})()</script></body></html>'
  )
}
const decode = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')

async function video(page, dest) {
  const fps = 24
  const processVideo = spawn(
    'ffmpeg',
    [
      '-nostdin',
      '-hide_banner',
      '-loglevel',
      'error',
      '-n',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      '-',
      '-an',
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '18',
      '-movflags',
      '+faststart',
      dest,
    ],
    { stdio: ['pipe', 'ignore', 'inherit'] },
  )
  async function* frames() {
    for (let frame = 0; frame < fps * 15; frame++)
      yield decode(await page.evaluate((t) => window.vibeMedia.movieFrame(t), frame / fps))
  }
  const [[code]] = await Promise.all([
    once(processVideo, 'close'),
    pipeline(frames(), processVideo.stdin),
  ])
  if (code !== 0) throw new Error('FFmpeg failed. Check that libx264 is installed.')
}
export async function exportMedia(dir, withVideo) {
  const { chromium } = await import('playwright-core')
  const browser = await chromium
    .launch(
      process.env.VIBE_CHROME ? { executablePath: process.env.VIBE_CHROME } : { channel: 'chrome' },
    )
    .catch(() => {
      throw new Error(
        'Chrome unavailable. Install Chrome or set VIBE_CHROME to your browser executable.',
      )
    })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    await page.goto(pathToFileURL(join(dir, 'index.html')).href)
    await page.evaluate(() => document.fonts.ready)
    for (const [vertical, name] of [
      [false, 'x.png'],
      [true, 'portrait.png'],
    ]) {
      const url = await page.evaluate((v) => window.vibeMedia.poster(0, v), vertical)
      await writeFile(join(dir, name), decode(url), { flag: 'wx', mode: 0o600 })
    }
    if (withVideo) await video(page, join(dir, 'awards.mp4'))
  } finally {
    await browser.close()
  }
}
