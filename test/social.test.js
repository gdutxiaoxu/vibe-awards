import { test } from 'node:test'
import assert from 'node:assert/strict'
import { counter, demo } from '../src/awards.js'
import { present } from '../src/presentation.js'
test('persona counts distinct chats and moment excludes estimates, ties use earliest day', () => {
  const c = counter(2026)
  const send = (id, text, day, estimated = false) =>
    c.accept({ agent: 'a', id, text, time: new Date(2026, 4, day, 12).getTime(), estimated })
  send('x', 'test', 4)
  send('x', 'test', 4)
  send('y', 'test', 3)
  send('z', 'plan', 3)
  send('q', 'hello', 4, true)
  const r = present(c.finish({}))
  const [role, peak] = r.awards
  assert.equal(role.role, 'test')
  assert.equal(role.value, 2)
  assert.equal(peak.date, '2026-05-03')
  assert.equal(peak.value, 2)
  assert.deepEqual(r.challenge, { kind: 'persona', role: 'test' })
})
test('roast toggles preserve bilingual custom captions and counts', () => {
  const data = demo(2026)
  const lines = { phrase: { en: 'My original caption.', zh: '我的台词。' } }
  const normal = present(data, { lines }),
    hot = present(data, { roast: true, lines })
  assert.deepEqual(
    hot.awards.map((a) => a.value),
    normal.awards.map((a) => a.value),
  )
  assert.ok(hot.awards.every((a) => a.roast && a.line === a.roast))
  assert.equal(hot.awards[0].standard, lines.phrase.zh)
  assert.equal(hot.alternate[0].standard, lines.phrase.en)
  assert.equal(hot.challenge.ids.length, 4)
  assert.deepEqual(Object.keys(hot.challenge).sort(), ['answer', 'ids', 'kind'])
})
test('missing dates never fabricate a moment', () => {
  const c = counter(2026)
  c.accept({ agent: 'a', id: 'y', text: 'hello', time: new Date(2026, 5, 1).getTime(), estimated: true })
  const r = present(c.finish({}))
  assert.equal(r.awards[0].role, 'open')
  assert.equal(
    r.awards.some((a) => a.id === 'moment'),
    false,
  )
})
