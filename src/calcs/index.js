import math from './math.js'
import everyday from './everyday.js'
import finance from './finance.js'
import health from './health.js'
import science from './science.js'
import fun from './fun.js'

export const GROUPS = ['Math', 'Everyday', 'Finance', 'Health', 'Science & Engineering', 'Fun & Misc']
export const CALCULATORS = [...math, ...everyday, ...finance, ...health, ...science, ...fun]
export const BY_ID = Object.fromEntries(CALCULATORS.map((c) => [c.id, c]))

/** Initial values for a calculator's fields. */
export function defaults(calc) {
  return Object.fromEntries(calc.fields.map((f) => [f.k, f.value]))
}

/** Run a calculator with raw (string) inputs, parsing number fields. Returns {rows, table?, matrix?}. */
import { parseNum } from '../lib/format.js'
export function runCalc(calc, raw) {
  const v = {}
  for (const f of calc.fields) {
    const x = raw[f.k] ?? f.value
    v[f.k] = f.type === 'number' ? parseNum(x) : x
  }
  const out = calc.run(v)
  return Array.isArray(out) ? { rows: out } : out
}
