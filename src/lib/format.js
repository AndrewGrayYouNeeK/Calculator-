// Number formatting helpers that hide floating-point noise.

/** Round away binary floating point noise (0.1 + 0.2 -> 0.3). */
export function clean(n, digits = 12) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return n
  if (n === 0) return 0
  return Number.parseFloat(n.toPrecision(digits))
}

function group(intStr) {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/**
 * Human-friendly number: thousands separators, no float noise,
 * scientific notation for very large / very small magnitudes.
 */
export function fmt(n, opts = {}) {
  const { digits = 10, grouping = true, maxDecimals } = opts
  if (typeof n === 'bigint') return n.toString()
  if (typeof n !== 'number') return String(n)
  if (Number.isNaN(n)) return 'Undefined'
  if (!Number.isFinite(n)) return n > 0 ? '∞' : '-∞'
  let r = clean(n, digits)
  if (maxDecimals !== undefined) r = Number(r.toFixed(maxDecimals))
  if (Object.is(r, -0) || r === 0) return '0'
  const a = Math.abs(r)
  if (a >= 1e15 || a < 1e-7) {
    return r.toExponential(digits - 1).replace(/\.?0+e/, 'e').replace('e+', 'e')
  }
  const s = String(r)
  if (s.includes('e')) {
    // e.g. 1e-7 boundary cases
    return r.toFixed(Math.min(20, digits + 7)).replace(/\.?0+$/, '')
  }
  const [i, f] = s.split('.')
  const neg = i.startsWith('-')
  const body = grouping ? group(neg ? i.slice(1) : i) : neg ? i.slice(1) : i
  return (neg ? '-' : '') + body + (f ? '.' + f : '')
}

/** Fixed decimals with grouping (e.g. money-like values). */
export function fixed(n, decimals = 2) {
  if (!Number.isFinite(n)) return fmt(n)
  const s = (Math.round(n * 10 ** decimals) / 10 ** decimals).toFixed(decimals)
  const [i, f] = s.split('.')
  const neg = i.startsWith('-')
  return (neg ? '-' : '') + group(neg ? i.slice(1) : i) + (f ? '.' + f : '')
}

export function money(n, currency = 'USD', locale = 'en-US') {
  if (!Number.isFinite(n)) return fmt(n)
  if (Math.abs(n) < 0.005) n = 0 // avoid "-$0.00"
  try {
    return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(n)
  } catch {
    return fixed(n, 2) + ' ' + currency
  }
}

export function pct(n, decimals = 2) {
  if (!Number.isFinite(n)) return fmt(n)
  return fmt(Number(n.toFixed(decimals))) + '%'
}

/** Parse a user-typed number, allowing commas, spaces and a leading $. */
export function parseNum(v) {
  if (typeof v === 'number') return v
  if (v === null || v === undefined) return NaN
  const s = String(v).trim().replace(/[,\s$€£¥]/g, '')
  if (s === '') return NaN
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/i.test(s)) return NaN
  return s.endsWith('%') ? Number.parseFloat(s) / 100 : Number(s)
}

/** Parse a list of numbers separated by commas, spaces, semicolons or newlines. */
export function parseList(text) {
  const parts = String(text).split(/[\s,;]+/).filter(Boolean)
  const nums = parts.map(parseNum)
  if (nums.some((x) => Number.isNaN(x))) throw new Error('List contains a value that is not a number')
  return nums
}
