import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CALCULATORS, BY_ID, GROUPS, defaults, runCalc } from '../src/calcs/index.js'
import { suvat, heatIndexF, windChillF, dewPointC } from '../src/calcs/science.js'
import { amortize } from '../src/calcs/finance.js'

const run = (id, over = {}) => {
  const c = BY_ID[id]
  return runCalc(c, { ...defaults(c), ...over })
}
const val = (out, label) => {
  const r = out.rows.find((x) => x.label === label)
  assert.ok(r, 'row "' + label + '" missing; have: ' + out.rows.map((x) => x.label).join(' | '))
  return r.value
}
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), a + ' ≈ ' + b)

test('every calculator is well-formed and runs with its defaults', () => {
  assert.ok(CALCULATORS.length >= 100, 'at least 100 calculators, have ' + CALCULATORS.length)
  const ids = new Set()
  for (const c of CALCULATORS) {
    assert.ok(!ids.has(c.id), 'duplicate id ' + c.id); ids.add(c.id)
    assert.ok(GROUPS.includes(c.group), c.id + ' group')
    assert.ok(c.title && c.desc && c.keywords, c.id + ' metadata')
    const out = runCalc(c, defaults(c))
    assert.ok(out.rows.length > 0, c.id + ' returns rows')
  }
})

test('percentage', () => {
  assert.equal(val(run('percentage', { mode: 'of', x: '15', y: '200' }), '15% of 200'), '30')
  assert.equal(val(run('percentage', { mode: 'change', x: '50', y: '75' }), 'Change'), '+50%')
  assert.equal(val(run('percentage', { mode: 'whole', x: '30', y: '15' }), '30 is 15% of'), '200')
})

test('tip, discount, sales tax', () => {
  assert.equal(val(run('tip', { bill: '100', tip: '20', people: '4', round: 'no' }), 'Per person'), '$30.00')
  assert.equal(val(run('discount', { price: '100', d1: '20', d2: '10' }), 'Sale price'), '$72.00')
  assert.equal(val(run('sales-tax', { amount: '107', rate: '7', mode: 'remove' }), 'Price before tax'), '$100.00')
})

test('dates', () => {
  assert.equal(val(run('date-diff', { a: '2024-01-01', b: '2025-01-01', inc: 'no' }), 'Days'), '366')
  assert.equal(val(run('date-add', { d: '2024-01-31', op: '+', y: '0', m: '1', w: '0', days: '0' }), 'ISO date'), '2024-02-29')
  assert.equal(val(run('age', { birth: '2000-02-29', at: '2026-12-13' }), 'Age'), '26 years, 9 months, 14 days')
  assert.equal(val(run('day-of-year', { d: '2026-12-13' }), 'ISO week'), '50')
  assert.equal(val(run('day-of-year', { d: '2021-01-03' }), 'ISO week'), '53')
  assert.equal(val(run('time-duration', { a: '22:00', b: '06:30', brk: '0' }), 'Duration'), '8 h 30 min')
})

test('finance', () => {
  // classic textbook: $200,000 at 6% for 30 years = $1,199.10/month
  const a = amortize(200000, 6, 360)
  close(a.payment, 1199.101050304, 1e-9)
  close(a.schedule.at(-1).balance, 0, 1e-6)
  assert.equal(val(run('loan', { P: '200000', rate: '6', years: '30', extra: '0' }), 'Monthly payment'), '$1,199.10')
  assert.equal(val(run('compound', { P: '1000', rate: '5', years: '10', n: '1', pmt: '0' }), 'Future value'), '$1,628.89')
  assert.equal(val(run('roi', { a: '1000', b: '2000', years: '5' }), 'Annualized (CAGR)'), '14.87%')
  assert.equal(val(run('break-even', { fixed: '1000', price: '15', vc: '5' }), 'Break-even units'), '100')
  assert.equal(val(run('margin', { mode: 'cp', cost: '60', x: '100' }), 'Gross margin'), '40%')
  assert.equal(val(run('margin', { mode: 'cp', cost: '60', x: '100' }), 'Markup'), '66.67%')
  assert.equal(val(run('apr-apy', { mode: 'apy', x: '12', n: '12' }), 'APY'), '12.6825%')
  assert.equal(val(run('npv-irr', { rate: '10', cf: '-100, 110' }), 'NPV'), '$0.00')
  assert.equal(val(run('npv-irr', { rate: '10', cf: '-100, 110' }), 'IRR'), '10%')
})

test('health', () => {
  assert.equal(val(run('bmi', { units: 'metric', kg: '70', cm: '175' }), 'BMI'), '22.9')
  assert.equal(val(run('bmi', { units: 'metric', kg: '70', cm: '175' }), 'Category'), 'Healthy weight')
  // Mifflin-St Jeor: 10*80 + 6.25*180 - 5*30 + 5 = 1780
  assert.equal(val(run('bmr', { units: 'metric', sex: 'm', age: '30', kg: '80', cm: '180', act: '1.2' }), 'BMR'), '1,780 kcal/day')
  assert.equal(val(run('due-date', { lmp: '2026-01-01', cycle: '28' }), 'Estimated due date'), 'Thursday, October 8, 2026')
  assert.equal(val(run('pace', { d: '10', u: 'km', t: '0:50:00' }), 'Pace'), '5:00 /km · 8:03 /mi')
})

test('science & engineering', () => {
  const o = run('ohms-law', { V: '12', I: '', R: '4', P: '' })
  assert.equal(val(o, 'Current'), '3 A'); assert.equal(val(o, 'Power'), '36 W')
  assert.equal(val(run('resistor', { bands: '4', b1: 'yellow', b2: 'violet', mul: 'red', tol: 'gold' }), 'Resistance'), '4.7 kΩ ±5%')
  assert.equal(val(run('resistor', { bands: '5', b1: 'brown', b2: 'black', b3: 'black', mul: 'brown', tol: 'brown' }), 'Resistance'), '1 kΩ ±1%')
  const k = suvat({ u: 0, a: 2, t: 5 })
  assert.equal(k.v, 10); assert.equal(k.s, 25)
  const k2 = suvat({ u: 10, v: 0, s: 25 })
  assert.equal(k2.a, -2); assert.equal(k2.t, 5)
  assert.equal(val(run('ideal-gas', { solve: 'V', P: '101.325', n: '1', T: '273.15' }), 'Volume'), '22.41396954 L')
  assert.equal(val(run('voltage-divider', { vin: '10', r1: '1000', r2: '1000', load: '' }), 'Output voltage'), '5 V')
  assert.equal(val(run('half-life', { N0: '100', hl: '10', t: '20' }), 'Remaining'), '25')
  assert.equal(Math.round(heatIndexF(90, 60)), 100) // NWS table: 90 °F, 60% → 100 °F
  assert.equal(Math.round(windChillF(0, 15)), -19) // NWS table: 0 °F, 15 mph → -19 °F
  close(dewPointC(25, 60), 16.69, 1e-3)
  assert.equal(val(run('resistors-sp', { list: '100, 100' }), 'Parallel'), '50 Ω')
  assert.equal(val(run('led-resistor', { vs: '5', vf: '2', ma: '20', n: '1' }), 'Resistor'), '150 Ω')
  assert.equal(val(run('ph', { mode: 'h', x: '1e-3' }), 'pH'), '3')
})

test('math calculators', () => {
  assert.equal(val(run('fraction', { a: '1/2', op: '+', b: '1/3' }), 'Result'), '5/6')
  assert.equal(val(run('quadratic', { a: '1', b: '0', c: '1' }), 'x1'), '0 + 1i')
  assert.equal(val(run('pythagorean', { a: '3', b: '4', c: '' }), 'c'), '5')
  assert.equal(val(run('triangle', { a: '3', b: '4', c: '5' }), 'Type'), 'Scalene, right')
  assert.equal(val(run('combinatorics', { n: '52', r: '5' }), 'Combinations nCr'), '2,598,960')
  assert.equal(val(run('base-convert', { n: 'FF', from: '16', to: '2' }), 'Decimal'), '255')
  assert.equal(val(run('prime', { n: '97' }), 'Prime?'), 'Yes, 97 is prime')
  assert.equal(val(run('statistics', { list: '1 2 3 4' }), 'Median'), '2.5')
  const m = run('matrix', { A: '1 2\n3 4', B: '5 6\n7 8', op: 'mul' })
  assert.deepEqual(m.matrix, [['19', '22'], ['43', '50']])
})

test('fun & misc', () => {
  assert.equal(val(run('roman', { x: '1994' }), 'Roman numeral'), 'MCMXCIV')
  assert.equal(val(run('roman', { x: 'xlii' }), 'Number'), '42')
  assert.equal(val(run('gpa', { list: 'A, 3\nB, 3' }), 'GPA'), '3.50')
  assert.equal(val(run('final-grade', { cur: '80', want: '85', w: '50' }), 'You need on the final'), '90%')
  assert.equal(val(run('birthday', { n: '23' }), 'Chance of a shared birthday'), '50.7297%')
  assert.equal(val(run('lottery', { k: '5', n: '69', bn: '26' }), 'Jackpot odds'), '1 in 292,201,338')
  for (let i = 0; i < 50; i++) {
    const t = Number(val(run('dice', { dice: '3d6+2' }), 'Total'))
    assert.ok(t >= 5 && t <= 20)
    const r = Number(val(run('random', { min: '1', max: '6', count: '1' }), 'Result'))
    assert.ok(r >= 1 && r <= 6 && Number.isInteger(r))
  }
})
