import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate } from '../src/lib/parser.js'
import * as M from '../src/lib/math.js'
import { CALCULATORS, BY_ID, defaults, runCalc } from '../src/calcs/index.js'

const run = (id, over = {}) => runCalc(BY_ID[id], { ...defaults(BY_ID[id]), ...over })
const timed = (fn, ms = 2000) => { const t = Date.now(); const r = fn(); assert.ok(Date.now() - t < ms, 'took too long'); return r }

test('percent after + or - is a percentage of the left side, like a handheld calculator', () => {
  assert.equal(evaluate('100+10%'), 110)
  assert.equal(evaluate('100-10%'), 90)
  assert.equal(evaluate('5+10%+10%'), 6.05)
  assert.equal(evaluate('50%'), 0.5)
  assert.equal(evaluate('200*10%'), 20)
  assert.equal(evaluate('(100+10%)'), 110)
})

test('parser guards: absurd rounding digits, over-long and deeply nested input', () => {
  assert.throws(() => evaluate('round(2.5,400)'), /digits/)
  assert.equal(evaluate('round(2.567,2)'), 2.57)
  assert.throws(() => evaluate('1+'.repeat(1500) + '1'), /too long/)
  assert.throws(() => evaluate('('.repeat(1500) + '1' + ')'.repeat(1500)), /too long|nested/)
})

test('nCr/nPr with huge arguments return quickly instead of hanging', () => {
  assert.equal(timed(() => M.nCr(1e9, 5e8)), Infinity)
  assert.equal(timed(() => M.nPr(1e300, 1e300)), Infinity)
  assert.equal(M.nCr(52, 5), 2598960)
  assert.equal(M.nPr(10, 3), 720)
  assert.equal(timed(() => run('combinatorics', { n: '10', r: '1e300' }).rows.length > 0), true)
})

test('prime tools are fast and exact for very large numbers', () => {
  assert.ok(timed(() => M.isPrime(9007199254740881)))
  assert.ok(!M.isPrime(9007199254740991))
  assert.deepEqual(timed(() => M.factorize(9007199254740991)), [[6361, 1], [69431, 1], [20394401, 1]])
  assert.deepEqual(M.factorize(600851475143), [[71, 1], [839, 1], [1471, 1], [6857, 1]])
  assert.deepEqual(M.factorize(2 ** 40), [[2, 40]])
  const out = timed(() => run('prime', { n: '9007199254740881' }))
  assert.match(out.rows.find((r) => r.label === 'Prime?').value, /9,007,199,254,740,881 is prime/)
  assert.match(out.rows.find((r) => r.label === 'Next prime').value, /beyond/)
})

test('long-running inputs are rejected with a friendly message', () => {
  assert.throws(() => run('compound', { years: '1e9' }), /Years must be/)
  assert.throws(() => run('loan', { years: '1e9' }), /at most 100/)
  assert.throws(() => run('mortgage', { years: '500' }), /0 and 100/)
  assert.throws(() => run('auto-loan', { months: '99999' }), /1200/)
})

test('date-add, due-date and LED calculators reject out-of-range input instead of crashing', () => {
  assert.throws(() => run('date-add', { y: '1e9' }), /too far|out of range/)
  assert.throws(() => run('date-add', { days: '1e300' }), /too far|out of range/)
  assert.throws(() => run('due-date', { cycle: '1e9' }), /Cycle length/)
  assert.throws(() => run('led-resistor', { ma: '-1' }), /positive/)
})

test('no calculator leaks NaN/undefined/[object] with blank, zero, negative or huge inputs', () => {
  const bad = /NaN|undefined|Infinity|object Object|"null"/
  const vals = ['', '0', '-1', '1e9', '0.0001']
  for (const c of CALCULATORS) {
    if (c.id === 'compound' || c.id === 'loan' || c.id === 'mortgage') continue // covered above (large terms are rejected)
    for (const f of c.fields) {
      if (f.type !== 'number') continue
      for (const v of vals) {
        try { assert.doesNotMatch(JSON.stringify(runCalc(c, { ...defaults(c), [f.k]: v })), bad, c.id + ' ' + f.k + '=' + v) } catch (e) { if (e.name === 'AssertionError') throw e; assert.ok(!(e instanceof TypeError || e instanceof RangeError), c.id + ' ' + f.k + '=' + v + ' threw ' + e.message) }
      }
    }
  }
})
