#!/usr/bin/env node
import { themes, languages, present } from '../src/presentation.js'
import { browse, openReport, doctor } from '../src/local.js'
import { personalize, styles } from '../src/lines.js'
import { parseArgs } from 'node:util'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { readFileSync } from 'node:fs'
import { analyze, demo } from '../src/awards.js'
import { agents, locations } from '../src/readers.js'
import { pageHTML, exportMedia } from '../src/render.js'
import { installSkill } from '../src/skill.js'

const help = [
  'Vibe Awards · Local AI coding year in review',
  '  vibe-awards [--year YYYY] [--source codex,claude,workbuddy,cursor,antigravity]',
  '              [--input PATH] [--out NEW_DIR] [--png] [--video]',
  '  vibe-awards --demo [--out NEW_DIR] [--png] [--video]',
  '  vibe-awards skill install <codex|claude|workbuddy|cursor|antigravity>',
  '  vibe-awards view [report-dir] | list [parent-dir] | doctor',
  '  --open           Open the report after generation.',
  '  --enhanced       With --demo only, preview the bundled AI example offline.',
  '  --style          With --ai: witty, warm, roast, friend, cinema, narrator.',
  '  --story          Render a 30s story instead of the short film, plus posters.',
  '  --narrate        Use macOS local speech for the 30s story (implies --story).',
  '  --lang zh|en     Initial page and media language (default zh).',
  '  --theme velvet|aurora|arcade    Initial theme for page and media.',
  '  --roast           Use playful roast captions. Switch back anytime on the page.',
  '  --lines FILE     Import agent-written bilingual captions locally.',
  '  --ai             Send award counts and dictionary phrase to VIBE_AI_BASE_URL.',
  '                   Set VIBE_AI_MODEL and optional VIBE_AI_KEY.',
  '  --input   Read only this file or directory. Requires one --source.',
  '  --png     Save two PNG cards with Chrome (VIBE_CHROME overrides path).',
  '  --video   Also render a silent 15s MP4 with Chrome and FFmpeg.',
  '  No options: read all supported local sources for this calendar year.',
  '  Creates index.html and awards.json. Offline unless --ai is set.',
].join('\n')
async function run() {
  const bool = { type: 'boolean' },
    str = { type: 'string' }
  const { values: v, positionals: args } = parseArgs({
    options: {
      year: str,
      lang: str,
      theme: str,
      lines: str,
      ai: bool,
      open: bool,
      enhanced: bool,
      story: bool,
      narrate: bool,
      style: str,
      roast: bool,
      source: str,
      input: str,
      out: str,
      help: { ...bool, short: 'h' },
      version: { ...bool, short: 'v' },
      demo: bool,
      png: bool,
      video: bool,
    },
    allowPositionals: true,
  })
  if (v.help) return console.log(help)
  if (v.version)
    return console.log(JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version)
  if (args.length) {
    if (!Object.keys(v).length) {
      if (args.length === 1 && args[0] === 'doctor') return doctor()
      if (args.length <= 2 && ['list', 'view'].includes(args[0])) return browse(...args)
    }
    if (args.length === 3 && args[0] === 'skill' && args[1] === 'install' && !Object.keys(v).length)
      return console.log(await installSkill(args[2]))
    throw new Error(help)
  }
  const lang = v.lang ?? 'zh',
    theme = v.theme ?? 'velvet'
  if (!languages.includes(lang) || !themes.includes(theme))
    throw new Error('Use --lang zh|en and --theme velvet|aurora|arcade')
  if (v.lines !== undefined && (!v.lines || v.ai)) throw new Error('Choose either --ai or --lines FILE.')
  if (v.enhanced && (!v.demo || v.ai || v.lines))
    throw new Error('--enhanced requires --demo and cannot be combined with --ai or --lines')
  if (v.style !== undefined && (!v.ai || !styles.includes(v.style)))
    throw new Error('Use --ai --style ' + styles.join('|'))
  if (v.narrate && process.platform !== 'darwin')
    throw new Error('--narrate needs macOS local speech. Use --story for a silent film.')
  const film = v.narrate || v.story ? 30 : v.video ? 15 : false
  const year = Number(v.year ?? new Date().getFullYear())
  if (!Number.isInteger(year) || year < 2000 || year > 9999) throw new Error('Expected --year YYYY')
  if (v.demo && (v.source !== undefined || v.input !== undefined))
    throw new Error('--demo cannot read local sources')
  const selected =
    v.source === undefined
      ? agents
      : [
          ...new Set(
            v.source.split(',').map((s) =>
              s
                .trim()
                .toLowerCase()
                .replace(/^claude[- ]?code$/, 'claude'),
            ),
          ),
        ]
  if (selected.some((id) => !agents.includes(id)))
    throw new Error('Unknown source. Choose ' + agents.join(', '))
  const paths = locations()
  if (v.input !== undefined) {
    if (selected.length !== 1 || !v.input) throw new Error('--input requires one --source and a path')
    paths[selected[0]] = [resolve(v.input)]
  }
  const dir = resolve(v.out ?? 'vibe-awards-' + year + '-' + Date.now())
  const onSource = (agent, r) => {
    console.log(
      agent +
        ' · ' +
        r.files +
        ' files · ' +
        r.sessions +
        ' sessions · ' +
        r.messages +
        ' inputs · ' +
        r.estimated +
        ' estimated dates',
    )
    if (r.errors || r.malformed || r.oversized)
      console.warn(
        agent +
          ' · ' +
          r.errors +
          ' read failures, ' +
          r.malformed +
          ' malformed, ' +
          r.oversized +
          ' oversized records skipped',
      )
  }
  const base = v.demo ? demo(year, lang) : await analyze({ year, selected, paths, onSource })
  if (!base.messages)
    throw new Error(
      'No eligible user messages for ' + year + '. Check --source, --input, --year or try --demo.',
    )
  await mkdir(dir, { recursive: false, mode: 0o700 })
  const extras = await personalize(base, v)
  const report = present(base, { lang, theme, film, roast: !!v.roast, ...extras })
  report.posters = !!(v.png || film)
  const story = report.stories[lang]
  const n = report.awards.filter((a) => a.lineSource).length
  console.log(
    'Captions · ' +
      (n ? extras.origin : 'built-in') +
      ' · ' +
      n +
      '/' +
      report.awards.length +
      ' personalized · Story · ' +
      story.source +
      ' (' +
      story.fields.length +
      '/5 custom fields)',
  )
  if (v.ai && story.source === 'built-in') console.warn('Using built-in story for ' + lang + '.')
  const save = (file, content) => writeFile(join(dir, file), content, { flag: 'wx', mode: 0o600 })
  await save('awards.json', JSON.stringify(report, null, 2) + '\n')
  await save('index.html', await pageHTML(report))
  console.log(
    (v.demo ? 'DEMO · ' : '') +
      report.sessions +
      ' sessions · ' +
      report.awards.length +
      ' awards\n' +
      join(dir, 'index.html'),
  )
  if (film === 30) await save('script.txt', story.script.join('\n') + '\n')
  if (v.png || film) {
    console.log('Rendering ' + (film ? 'PNG + MP4' : 'PNG') + ' …')
    await exportMedia(dir, film, v.narrate ? { lang, script: story.script } : null)
    console.log('Saved · x.png · portrait.png' + (film ? ' · awards.mp4' : '') + ' in ' + dir)
  }
  if (v.open) await openReport(join(dir, 'index.html'))
  else console.log('Open · vibe-awards view ' + JSON.stringify(dir))
}
run().catch((error) => {
  console.error(
    error.code === 'EEXIST'
      ? 'Destination exists. Choose a new directory. No existing files overwritten.'
      : error.code === 'ENOENT' && error.path === 'ffmpeg'
        ? 'Install FFmpeg for --video.'
        : error.message,
  )
  process.exitCode = 1
})
