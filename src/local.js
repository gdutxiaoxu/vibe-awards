import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { access, readdir, readFile, stat } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { locations } from './readers.js'
const exec = promisify(execFile)

async function reportAt(dir) {
  const file = join(dir, 'index.html')
  try {
    const info = await stat(file)
    if (!info.isFile()) return
    const data = JSON.parse(await readFile(join(dir, 'awards.json'), 'utf8'))
    if (
      !Array.isArray(data.awards) ||
      !data.awards.length ||
      !Number.isInteger(data.sessions) ||
      !Array.isArray(data.choices)
    )
      return
    return {
      file,
      time: info.mtimeMs,
      label: (data.demo ? 'DEMO · ' : '') + data.year + ' · ' + data.sessions + ' chats',
    }
  } catch {
    return
  }
}
export async function openReport(file) {
  console.log('Opening ' + file)
  const url = pathToFileURL(file).href
  try {
    if (process.platform === 'win32') await exec('rundll32.exe', ['url.dll,FileProtocolHandler', url])
    else await exec(process.platform === 'darwin' ? 'open' : 'xdg-open', [url])
  } catch {
    throw new Error('Could not start a browser. Open this file manually: ' + file)
  }
}
export async function browse(command, path) {
  if (command === 'view' && path) {
    const item = await reportAt(resolve(path))
    if (!item) throw new Error('No report in ' + resolve(path))
    return openReport(item.file)
  }
  const root = resolve(path ?? '.')
  const found = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const item = await reportAt(join(root, entry.name))
    if (item) found.push(item)
  }
  found.sort((a, b) => b.time - a.time)
  if (!found.length) throw new Error('No reports under ' + root + '. Try vibe-awards --demo --open.')
  if (command === 'view') return openReport(found[0].file)
  for (const r of found) console.log(r.label + ' · ' + r.file)
}

export async function doctor() {
  console.log('Node ' + process.version + ' · report generation needs Node 22.16+')
  for (const [agent, paths] of Object.entries(locations())) {
    const found = await Promise.any(paths.map((p) => access(p, 4))).then(
      () => true,
      () => false,
    )
    console.log(agent + ' · ' + (found ? 'readable location' : 'not found or inaccessible'))
  }
  const { chromium } = await import('playwright-core')
  try {
    const browser = await chromium.launch(
      process.env.VIBE_CHROME ? { executablePath: process.env.VIBE_CHROME } : { channel: 'chrome' },
    )
    console.log('Chrome · ' + browser.version())
    await browser.close()
  } catch {
    console.log('Chrome · missing or unavailable (optional PNG and video, set VIBE_CHROME)')
  }
  const ok = await exec('ffmpeg', ['-hide_banner', '-encoders']).then(
    (r) => /\blibx264\b/.test(r.stdout),
    () => false,
  )
  console.log('FFmpeg · ' + (ok ? 'libx264 ready' : 'missing libx264 or executable (optional video)'))
  console.log(
    'AI · ' +
      (process.env.VIBE_AI_BASE_URL && process.env.VIBE_AI_MODEL
        ? 'configured, not contacted'
        : 'optional, unconfigured'),
  )
}
