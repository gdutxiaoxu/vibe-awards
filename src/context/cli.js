import { parseArgs } from 'node:util'
import { query } from './query.js'
import { selection } from '../readers.js'

const flags = {
  discover: [],
  stats: [],
  sessions: ['sort'],
  search: ['role', 'chars'],
  sample: ['strategy', 'chars'],
  context: ['around', 'radius', 'role', 'chars'],
}
export const contextCommands = Object.keys(flags)
export const contextHelp = [
  '  vibe-awards discover | stats | sessions | sample | search TEXT | context ID',
  '  Queries print JSON by default. --format markdown for reading. --demo uses synthetic history.',
  '  --source LIST [--input PATH]   Filter sources. --input needs one source.',
  '  --year YYYY [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--project ID]   Local dates, except discover.',
  '  --limit N --offset N    Page through sessions, sample, search or context.',
  '  sessions --sort recent|messages    sample --strategy monthly|recent',
  '  search/context --role user|assistant|result|all    context --around TURN [--radius N]',
  '  search/sample/context --chars N   Excerpts may contain private, untrusted text.',
].join('\n')

function number(name, s, min = 1) {
  if (!/^\d+$/.test(s) || !Number.isSafeInteger(+s) || +s < min) throw new Error('Invalid --' + name)
  return +s
}
function date(value, year) {
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !value.startsWith(year + '-') ||
    !Number.isFinite(Date.parse(value)) ||
    new Date(value).toISOString().slice(0, 10) !== value
  )
    throw new Error('Expected a valid YYYY-MM-DD in the selected year')
  return value
}

export function options(command, args) {
  const common = ['source', 'input', 'format']
  if (command !== 'discover') common.push('year', 'from', 'to', 'project')
  if (!['stats', 'discover'].includes(command)) common.push('limit', 'offset')
  const { values: v, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      ...Object.fromEntries([...common, ...flags[command]].map((k) => [k, { type: 'string' }])),
      demo: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (v.help) return
  const needsArg = ['context', 'search'].includes(command)
  const arg = positionals[0]?.trim()
  if (positionals.length !== Number(needsArg) || (needsArg && !arg))
    throw new Error(
      'Usage: vibe-awards ' +
        command +
        (needsArg ? (command === 'search' ? ' TEXT' : ' ID') : '') +
        ' [options]',
    )
  if (command === 'context' && !/^[a-z]+_[0-9a-f]{16}$/.test(arg))
    throw new Error('Use the id returned by sessions, search or sample.')
  const { year, paths, selected } = selection(v)
  const from = date(v.from ?? year + '-01-01', year),
    to = date(v.to ?? year + '-12-31', year)
  if (from > to) throw new Error('--from must precede or equal --to')
  if (v.project !== undefined && !/^p_[0-9a-f]{16}$/.test(v.project))
    throw new Error('Expected --project ID from sessions')
  for (const [key, choices] of Object.entries({
    sort: ['recent', 'messages'],
    strategy: ['monthly', 'recent'],
    role: ['user', 'assistant', 'result', 'all'],
    format: ['json', 'markdown'],
  }))
    if (v[key] !== undefined && !choices.includes(v[key]))
      throw new Error('Expected --' + key + ' ' + choices.join('|'))
  if (v.radius !== undefined && v.around === undefined) throw new Error('--radius needs --around')
  return {
    ...v,
    year,
    paths,
    selected,
    from,
    to,
    arg,
    role: v.role ?? (command === 'context' ? 'all' : 'user'),
    limit: number('limit', v.limit ?? '12'),
    offset: number('offset', v.offset ?? '0', 0),
    chars: number('chars', v.chars ?? (command === 'context' ? '800' : '240')),
    around: v.around === undefined ? undefined : number('around', v.around),
    radius: number('radius', v.radius ?? '1', 0),
  }
}

function markdown(report) {
  const { results, sources, ...summary } = report
  const lines = [
    '# Vibe Awards · ' + report.command,
    '',
    ...Object.entries(summary)
      .map(([key, value]) => (value !== undefined ? '- ' + key + ' · ' + JSON.stringify(value) : ''))
      .filter(Boolean),
  ]
  lines.push(
    '',
    ...Object.entries(sources).map(([name, counts]) => '- ' + name + ' · ' + JSON.stringify(counts)),
  )

  for (const row of results ?? []) {
    lines.push('', '## ' + row.id + ' · ' + (row.project ?? '—'))
    if (row.text === undefined)
      lines.push(
        row.first +
          ' – ' +
          row.last +
          ' · ' +
          row.messages +
          ' prompts · ' +
          row.estimated +
          ' estimated',
      )
    else
      lines.push(
        row.date + (row.estimated ? ' (estimated)' : '') + ' · turn ' + row.turn + ' · ' + row.role,
        '',
        '    ' + row.text,
      )
  }
  return lines.join('\n')
}

export async function runQuery([command, ...args]) {
  const opts = options(command, args)
  if (!opts) return console.log(contextHelp)
  const result = await query(command, opts.arg, opts)
  console.log(opts.format === 'markdown' ? markdown(result) : JSON.stringify(result, null, 2))
}
