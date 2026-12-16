import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  displayName,
  splitLegacy,
  bottleFill,
  dateKey,
  validate,
  summarize,
  hk,
  csvText
} from '../src/model.js'
const now = Date.parse('2026-12-15T16:00:00Z')
const first = {
  occurred_at: new Date(now - 1).toISOString(),
  member: 'jerry',
  steps: 5000,
  reps: 1,
  minutes: 7,
  gym: 0,
  tags: ['Gaming', 'Reading']
}
test('Hong Kong midnight rolls the day and matches adjacent dates', () => {
  assert.equal(hk(now), '2026-12-16T00:00')
  assert.equal(dateKey(now - 1), '2026-12-15')
  const s = summarize(
    [first, { ...first, occurred_at: new Date(now).toISOString(), steps: 888, gym: 22 }],
    'jerry',
    now
  )
  assert.equal(s.streak, 2)
  assert.equal(s.pairs.jerry[0].nextSteps, 888)
  assert.equal(s.pairs.jerry[0].gym, 22)
  assert.equal(s.circadianHours.jerry[23], 1)
  assert.equal(s.circadianHours.jerry[0], 1)
  assert.equal(s.weeklyHistory.jerry.steps[6], 888)
  assert.equal(s.allTimeBaseReps.jerry, 2)
  assert.equal(s.allTimeBaseReps.jonus, 0)
  assert.equal(s.cooldownHours.jerry, 0)
})
test('Split minutes with no double-counting, no fabricated gaps or zero-minute defaults', () => {
  const s = summarize(
    [first, { ...first, minutes: 0, occurred_at: new Date(now - 86400001 - 86400000).toISOString() }],
    'jerry',
    now
  )
  assert.equal(s.pairs.jerry.length, 0)
  assert.equal(s.platformStats.jerry.Gaming.totalMins + s.platformStats.jerry.Reading.totalMins, 7)
  assert.equal(s.records.find((r) => r.rawDate === '2026-12-15' && r.member === 'jerry').squeezeCount, 1)
  assert.match(csvText(s.records, { jerry: 5, jonus: 2.5 }), /5.0/)
  assert.throws(() => validate({ ...first, minutes: 2, reps: 0 }, now))
  assert.throws(() => validate({ ...first, steps: -1 }, now))
  assert.throws(() => validate({ ...first, occurred_at: new Date(now + 1000).toISOString() }, now))
})

test('One total per member and Hong Kong day, independent of sessions', () => {
  const migrated = splitLegacy([
    first,
    { ...first, steps: 3000 },
    { ...first, member: 'jonus', reps: 0, minutes: 0, tags: [] },
    { ...first, occurred_at: new Date(now).toISOString(), steps: 300 }
  ])
  assert.equal(migrated.filter((e) => e.is_steps).length, 3)
  assert.ok(migrated.filter((e) => !e.is_steps).every((e) => !e.steps))
  const today = summarize(migrated, 'jerry', now - 1).records.find((r) => r.member === 'jerry')
  assert.equal(today.steps, 8000)
  assert.equal(today.squeezeCount, 2)
  const without = migrated.filter((e) => e.is_steps)
  assert.equal(summarize(without, 'jerry', now - 1).records.find((r) => r.member === 'jerry').steps, 8000)
  assert.throws(() => validate({ ...first, is_steps: true }, now))
  assert.throws(() => validate({ ...first, is_steps: false }, now))
})
test('Carry over only the remainder at every capacity', () => {
  for (const size of [15, 30, 75, 150, 250, 500]) {
    assert.deepEqual(bottleFill(0, size), { full: 0, current: 0, pct: 0 })
    assert.deepEqual(bottleFill(size, size), { full: 1, current: 0, pct: 0 })
    assert.equal(bottleFill(size * 3 + 2.5, size).current, 2.5)
    assert.equal(bottleFill(size * 3 + 2.5, size).full, 3)
  }
})

test('Custom profile names respect Unicode, whitespace and length', () => {
  assert.equal(displayName('  小明   Chan '), '小明 Chan')
  for (const name of ['   ', null, 'a'.repeat(21)]) assert.throws(() => displayName(name))
})
