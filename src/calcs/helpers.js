// Shared helpers for calculator definitions.
import { fmt } from '../lib/format.js'

export class InputError extends Error {}

const opt = (options) => options.map((x) => (Array.isArray(x) ? x : [x, x]))

/** Field builders. Number fields arrive in run() as numbers (NaN when blank); others as strings. */
export const F = {
  num: (k, label, value = '', o = {}) => ({ k, label, type: 'number', value: String(value), ...o }),
  sel: (k, label, options, value, o = {}) => ({ k, label, type: 'select', options: opt(options), value: value ?? opt(options)[0][0], ...o }),
  text: (k, label, value = '', o = {}) => ({ k, label, type: 'text', value, ...o }),
  area: (k, label, value = '', o = {}) => ({ k, label, type: 'textarea', value, ...o }),
  date: (k, label, value = todayISO(), o = {}) => ({ k, label, type: 'date', value, ...o }),
  time: (k, label, value = '09:00', o = {}) => ({ k, label, type: 'time', value, ...o }),
}

export function req(...xs) {
  for (const x of xs) if (typeof x !== 'number' || !Number.isFinite(x)) throw new InputError('Fill in all the required fields with numbers')
}
export function check(cond, msg) { if (!cond) throw new InputError(msg) }
export const given = (x) => typeof x === 'number' && Number.isFinite(x)

/** A result row. Numbers are formatted automatically. */
export const row = (label, value, o = {}) => ({ label, value: typeof value === 'number' ? fmt(value) : String(value), ...o })

export function todayISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
}
/** 'YYYY-MM-DD' -> UTC midnight ms (avoids DST issues). */
export function parseDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim())
  if (!m) throw new InputError('Pick a valid date')
  return Date.UTC(+m[1], +m[2] - 1, +m[3])
}
export const DAY = 86400000
export function iso(ms) { return new Date(ms).toISOString().slice(0, 10) }
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export function longDate(ms) {
  const d = new Date(ms)
  return WEEKDAYS[d.getUTCDay()] + ', ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear()
}
/** Calendar difference (years, months, days) between two UTC dates, a <= b. */
export function ymd(a, b) {
  const A = new Date(a), B = new Date(b)
  let y = B.getUTCFullYear() - A.getUTCFullYear()
  let m = B.getUTCMonth() - A.getUTCMonth()
  let d = B.getUTCDate() - A.getUTCDate()
  if (d < 0) {
    m--
    d += new Date(Date.UTC(B.getUTCFullYear(), B.getUTCMonth(), 0)).getUTCDate()
  }
  if (m < 0) { y--; m += 12 }
  return { y, m, d }
}
export function addMonths(ms, months) {
  const d = new Date(ms)
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1))
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(d.getUTCDate(), last))
  return target.getTime()
}
/** Parse "h:m:s", "h:m" or plain minutes/seconds-ish strings into seconds. */
export function parseHMS(s) {
  s = String(s || '').trim()
  if (!s) throw new InputError('Enter a time like 1:23:45')
  const neg = s.startsWith('-')
  if (neg) s = s.slice(1)
  const parts = s.split(':').map(Number)
  if (parts.some((x) => !Number.isFinite(x)) || parts.length > 3) throw new InputError('Use the format h:mm:ss')
  while (parts.length < 3) parts.unshift(0)
  const sec = parts[0] * 3600 + parts[1] * 60 + parts[2]
  return neg ? -sec : sec
}
export function hms(sec, showSign = true) {
  const neg = sec < 0
  sec = Math.abs(sec)
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec - h * 3600 - m * 60
  const ss = Number.isInteger(s) ? String(s).padStart(2, '0') : s.toFixed(1).padStart(4, '0')
  return (neg && showSign ? '-' : '') + h + ':' + String(m).padStart(2, '0') + ':' + ss
}
export function parseClock(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim())
  if (!m) throw new InputError('Enter a time like 09:30')
  return +m[1] * 60 + +m[2]
}
export function clock(min) {
  min = ((Math.round(min) % 1440) + 1440) % 1440
  const h = Math.floor(min / 60), m = min % 60
  const h12 = h % 12 || 12
  return h12 + ':' + String(m).padStart(2, '0') + ' ' + (h < 12 ? 'AM' : 'PM')
}
/** Secure-ish random float in [0,1). */
export function rand() {
  if (globalThis.crypto && globalThis.crypto.getRandomValues) {
    const a = new Uint32Array(2)
    globalThis.crypto.getRandomValues(a)
    return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53
  }
  return Math.random()
}
export const randInt = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1))

/** Standard normal CDF (Abramowitz & Stegun 7.1.26 via erf, |error| < 1.5e-7). */
export function normCdf(z) {
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2)
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2)
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2
}
