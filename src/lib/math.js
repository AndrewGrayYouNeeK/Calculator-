// Pure math helpers used by the parser and the calculators.

export class CalcError extends Error {}

export function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b)
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new CalcError('GCD needs integers')
  while (b) [a, b] = [b, a % b]
  return a
}
export function lcm(a, b) {
  if (a === 0 || b === 0) return 0
  return Math.abs(a / gcd(a, b) * b)
}
export const gcdList = (xs) => xs.reduce((a, b) => gcd(a, b))
export const lcmList = (xs) => xs.reduce((a, b) => lcm(a, b))

// Lanczos approximation (g=7, n=9)
const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
export function gamma(z) {
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z))
  z -= 1
  let x = LG[0]
  for (let i = 1; i < 9; i++) x += LG[i] / (z + i)
  const t = z + 7.5
  return Math.sqrt(2 * Math.PI) * t ** (z + 0.5) * Math.exp(-t) * x
}
export function factorial(n) {
  if (Number.isInteger(n)) {
    if (n < 0) throw new CalcError('Factorial of a negative integer is undefined')
    if (n > 170) return Infinity
    let r = 1
    for (let i = 2; i <= n; i++) r *= i
    return r
  }
  if (n < 0 && Number.isInteger(n)) throw new CalcError('Undefined')
  return gamma(n + 1)
}
export function nPr(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) throw new CalcError('nPr needs non-negative integers')
  if (r > n) return 0
  let x = 1
  for (let i = n - r + 1; i <= n; i++) { x *= i; if (!Number.isFinite(x)) return Infinity }
  return x
}
export function nCr(n, r) {
  if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) throw new CalcError('nCr needs non-negative integers')
  if (r > n) return 0
  r = Math.min(r, n - r)
  let x = 1
  for (let i = 1; i <= r; i++) { x = (x * (n - r + i)) / i; if (!Number.isFinite(x)) return Infinity }
  return Math.round(x) === x || x > 2 ** 53 ? x : Math.round(x)
}

function modPow(b, e, m) {
  let r = 1n
  b %= m
  while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n }
  return r
}
/** Deterministic Miller-Rabin for BigInt (exact below 3.3e24, so exact for every safe integer). */
function isPrimeBig(n) {
  if (n < 2n) return false
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) { if (n === p) return true; if (n % p === 0n) return false }
  let d = n - 1n, r = 0
  while ((d & 1n) === 0n) { d >>= 1n; r++ }
  for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    let x = modPow(a, d, n)
    if (x === 1n || x === n - 1n) continue
    let comp = true
    for (let i = 1; i < r; i++) { x = (x * x) % n; if (x === n - 1n) { comp = false; break } }
    if (comp) return false
  }
  return true
}
export function isPrime(n) {
  if (!Number.isInteger(n) || n < 2) return false
  if (n < 4) return true
  if (n % 2 === 0 || n % 3 === 0) return false
  if (n < 1e12) { for (let i = 5; i * i <= n; i += 6) if (n % i === 0 || n % (i + 2) === 0) return false; return true }
  return isPrimeBig(BigInt(n))
}
const bgcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a }
function rho(n) {
  if (n % 2n === 0n) return 2n
  for (let c = 1n; ; c++) {
    let x = 2n, y = 2n, d = 1n
    const f = (v) => (v * v + c) % n
    while (d === 1n) { x = f(x); y = f(f(y)); d = bgcd(x > y ? x - y : y - x, n) }
    if (d !== n) return d
  }
}
export function factorize(n) {
  if (!Number.isSafeInteger(n) || n < 2) throw new CalcError('Enter a whole number ≥ 2 (up to 9,007,199,254,740,991)')
  const f = []
  const push = (p) => { const last = f[f.length - 1]; if (last && last[0] === p) last[1]++; else f.push([p, 1]) }
  while (n % 2 === 0) { push(2); n /= 2 }
  for (let i = 3; i <= 1000 && i * i <= n; i += 2) while (n % i === 0) { push(i); n /= i }
  if (n > 1) {
    // remaining cofactor has no prime factors below 1000: split with Pollard's rho
    const out = []
    const split = (m) => {
      if (m === 1n) return
      if (isPrimeBig(m)) { out.push(Number(m)); return }
      const d = rho(m)
      split(d); split(m / d)
    }
    split(BigInt(n))
    out.sort((a, b) => a - b).forEach(push)
  }
  return f
}
export function divisors(n) {
  const out = []
  for (let i = 1; i * i <= n; i++) if (n % i === 0) { out.push(i); if (i !== n / i) out.push(n / i) }
  return out.sort((a, b) => a - b)
}

// ---------- statistics ----------
export function stats(xs) {
  if (!xs.length) throw new CalcError('Enter at least one number')
  const n = xs.length
  const sorted = [...xs].sort((a, b) => a - b)
  const sum = xs.reduce((a, b) => a + b, 0)
  const mean = sum / n
  const median = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2
  const counts = new Map()
  for (const x of xs) counts.set(x, (counts.get(x) || 0) + 1)
  const maxC = Math.max(...counts.values())
  const modes = maxC === 1 && n > 1 ? [] : [...counts].filter(([, c]) => c === maxC).map(([v]) => v).sort((a, b) => a - b)
  const ss = xs.reduce((a, x) => a + (x - mean) ** 2, 0)
  const popVar = ss / n
  const sampleVar = n > 1 ? ss / (n - 1) : NaN
  const q = (p) => { // linear interpolation (type 7)
    const h = (n - 1) * p, lo = Math.floor(h)
    return sorted[lo] + (h - lo) * ((sorted[Math.min(lo + 1, n - 1)]) - sorted[lo])
  }
  return {
    count: n, sum, mean, median, modes, min: sorted[0], max: sorted[n - 1], range: sorted[n - 1] - sorted[0],
    popVar, sampleVar, popSd: Math.sqrt(popVar), sampleSd: Math.sqrt(sampleVar),
    q1: q(0.25), q3: q(0.75), geoMean: xs.every((x) => x > 0) ? Math.exp(xs.reduce((a, x) => a + Math.log(x), 0) / n) : NaN,
    sumSquares: xs.reduce((a, x) => a + x * x, 0), sorted,
  }
}

// ---------- equation solvers ----------
export function solveLinear(a, b, c = 0) { // a x + b = c
  if (a === 0) return b === c ? { all: true } : { none: true }
  return { x: (c - b) / a }
}
export function solveQuadratic(a, b, c) {
  if (a === 0) {
    const l = solveLinear(b, c, 0)
    return { linear: true, ...l }
  }
  const d = b * b - 4 * a * c
  if (d > 0) {
    // numerically stable form
    const q = -0.5 * (b + Math.sign(b || 1) * Math.sqrt(d))
    const r = [q / a, c / q].sort((x, y) => x - y)
    return { disc: d, real: r }
  }
  if (d === 0) return { disc: 0, real: [-b / (2 * a)] }
  return { disc: d, complex: [{ re: -b / (2 * a), im: Math.sqrt(-d) / (2 * a) }, { re: -b / (2 * a), im: -Math.sqrt(-d) / (2 * a) }] }
}
export function solveCubic(a, b, c, d) {
  if (a === 0) return solveQuadratic(b, c, d)
  b /= a; c /= a; d /= a
  const p = (3 * c - b * b) / 3
  const q = (2 * b ** 3 - 9 * b * c + 27 * d) / 27
  const disc = (q / 2) ** 2 + (p / 3) ** 3
  const shift = -b / 3
  const eps = 1e-12
  if (Math.abs(disc) < eps) {
    const u = Math.cbrt(-q / 2)
    return { real: [...new Set([2 * u + shift, -u + shift].map((x) => Number(x.toPrecision(14))))].sort((x, y) => x - y) }
  }
  if (disc > 0) {
    const s = Math.sqrt(disc)
    const u = Math.cbrt(-q / 2 + s), v = Math.cbrt(-q / 2 - s)
    const re = -(u + v) / 2 + shift, im = (Math.sqrt(3) / 2) * (u - v)
    return { real: [u + v + shift], complex: [{ re, im }, { re, im: -im }] }
  }
  const r = Math.sqrt(-((p / 3) ** 3))
  const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))))
  const m = 2 * Math.cbrt(r)
  return { real: [0, 1, 2].map((k) => m * Math.cos((phi + 2 * Math.PI * k) / 3) + shift).sort((x, y) => x - y) }
}
/** Solve A x = b with Gaussian elimination + partial pivoting. */
export function solveSystem(A, b) {
  const n = A.length
  const M = A.map((row, i) => [...row, b[i]])
  for (let col = 0; col < n; col++) {
    let piv = col
    for (let r = col + 1; r < n; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r
    if (Math.abs(M[piv][col]) < 1e-12) throw new CalcError('No unique solution (the system is singular)')
    ;[M[col], M[piv]] = [M[piv], M[col]]
    for (let r = 0; r < n; r++) {
      if (r === col) continue
      const f = M[r][col] / M[col][col]
      for (let k = col; k <= n; k++) M[r][k] -= f * M[col][k]
    }
  }
  return M.map((row, i) => row[n] / row[i])
}

// ---------- matrices ----------
export function parseMatrix(text) {
  const rows = String(text).trim().split(/\n|;/).map((r) => r.trim()).filter(Boolean)
    .map((r) => r.split(/[\s,]+/).filter(Boolean).map(Number))
  if (!rows.length) throw new CalcError('Matrix is empty')
  if (rows.some((r) => r.some((x) => Number.isNaN(x)))) throw new CalcError('Matrix has a non-number')
  if (rows.some((r) => r.length !== rows[0].length)) throw new CalcError('Every matrix row needs the same number of columns')
  return rows
}
export const transpose = (A) => A[0].map((_, j) => A.map((r) => r[j]))
export function matAdd(A, B, sign = 1) {
  if (A.length !== B.length || A[0].length !== B[0].length) throw new CalcError('Matrices must be the same size')
  return A.map((r, i) => r.map((x, j) => x + sign * B[i][j]))
}
export function matMul(A, B) {
  if (A[0].length !== B.length) throw new CalcError('Columns of A must equal rows of B')
  return A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)))
}
export function det(A) {
  const n = A.length
  if (A.some((r) => r.length !== n)) throw new CalcError('Determinant needs a square matrix')
  const M = A.map((r) => [...r])
  let d = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (M[p][c] === 0) return 0
    if (p !== c) { [M[p], M[c]] = [M[c], M[p]]; d = -d }
    d *= M[c][c]
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c]
      for (let k = c; k < n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return d
}
export function inverse(A) {
  const n = A.length
  if (A.some((r) => r.length !== n)) throw new CalcError('Inverse needs a square matrix')
  const M = A.map((r, i) => [...r, ...r.map((_, j) => (i === j ? 1 : 0))])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < 1e-12) throw new CalcError('Matrix is singular (no inverse)')
    ;[M[p], M[c]] = [M[c], M[p]]
    const pv = M[c][c]
    for (let k = 0; k < 2 * n; k++) M[c][k] /= pv
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const f = M[r][c]
      for (let k = 0; k < 2 * n; k++) M[r][k] -= f * M[c][k]
    }
  }
  return M.map((r) => r.slice(n))
}

// ---------- fractions ----------
export function reduceFrac(n, d) {
  if (d === 0) throw new CalcError('Denominator cannot be zero')
  const g = gcd(n, d) || 1
  const s = d < 0 ? -1 : 1
  return [(s * n) / g, (s * d) / g]
}
export function fracOp(a, b, op) {
  const [an, ad] = a, [bn, bd] = b
  switch (op) {
    case '+': return reduceFrac(an * bd + bn * ad, ad * bd)
    case '-': return reduceFrac(an * bd - bn * ad, ad * bd)
    case '*': return reduceFrac(an * bn, ad * bd)
    case '/': if (bn === 0) throw new CalcError('Cannot divide by zero'); return reduceFrac(an * bd, ad * bn)
    default: throw new CalcError('Unknown operation')
  }
}
export function mixed([n, d]) {
  if (d === 1) return String(n)
  const w = Math.trunc(n / d), r = Math.abs(n % d)
  if (w === 0) return n + '/' + d
  return w + ' ' + r + '/' + d
}
/** Best rational approximation via continued fractions. */
export function toFraction(x, maxDen = 1e6) {
  if (Number.isInteger(x)) return [x, 1]
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1, b = x
  for (let i = 0; i < 64; i++) {
    const a = Math.floor(b)
    const h2 = a * h1 + h0, k2 = a * k1 + k0
    if (k2 > maxDen) break
    h0 = h1; h1 = h2; k0 = k1; k1 = k2
    if (Math.abs(x - h1 / k1) < 1e-12 * Math.max(1, Math.abs(x))) break
    b = 1 / (b - a)
    if (!Number.isFinite(b)) break
  }
  return reduceFrac(h1, k1)
}

// ---------- bases ----------
const DIG = '0123456789abcdefghijklmnopqrstuvwxyz'
export function convertBase(str, from, to) {
  if (from < 2 || from > 36 || to < 2 || to > 36) throw new CalcError('Bases must be between 2 and 36')
  let s = String(str).trim().toLowerCase().replace(/[_\s]/g, '')
  let neg = false
  if (s.startsWith('-')) { neg = true; s = s.slice(1) }
  if (!s) throw new CalcError('Enter a number')
  let v = 0n
  const B = BigInt(from)
  for (const ch of s) {
    const d = DIG.indexOf(ch)
    if (d < 0 || d >= from) throw new CalcError('"' + ch + '" is not a valid base-' + from + ' digit')
    v = v * B + BigInt(d)
  }
  return (neg && v !== 0n ? '-' : '') + v.toString(to).toUpperCase()
}

// ---------- roman numerals ----------
const ROM = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
export function toRoman(n) {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new CalcError('Roman numerals cover 1 to 3999')
  let s = ''
  for (const [v, r] of ROM) while (n >= v) { s += r; n -= v }
  return s
}
export function fromRoman(s) {
  s = String(s).trim().toUpperCase()
  if (!/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(s) || !s) throw new CalcError('Not a valid Roman numeral')
  let n = 0, i = 0
  for (const [v, r] of ROM) while (s.startsWith(r, i)) { n += v; i += r.length }
  return n
}

// ---------- number to words ----------
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion']
function under1000(n) {
  const out = []
  if (n >= 100) { out.push(ONES[Math.floor(n / 100)] + ' hundred'); n %= 100 }
  if (n >= 20) { out.push(TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '')) } else if (n > 0) out.push(ONES[n])
  return out.join(' ')
}
export function numberToWords(n) {
  if (!Number.isSafeInteger(n)) throw new CalcError('Enter a whole number up to about 9 quadrillion')
  if (n === 0) return 'zero'
  if (n < 0) return 'negative ' + numberToWords(-n)
  const parts = []
  let i = 0
  while (n > 0) {
    const chunk = n % 1000
    if (chunk) parts.unshift(under1000(chunk) + (SCALES[i] ? ' ' + SCALES[i] : ''))
    n = Math.floor(n / 1000); i++
  }
  return parts.join(' ')
}
