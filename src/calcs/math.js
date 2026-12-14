import { F, req, check, given, row } from './helpers.js'
import { fmt } from '../lib/format.js'
import { parseList } from '../lib/format.js'
import * as M from '../lib/math.js'

const G = 'Math'
const cplx = ({ re, im }) => fmt(re) + (im < 0 ? ' − ' : ' + ') + fmt(Math.abs(im)) + 'i'
const matRows = (A) => A.map((r) => r.map((x) => fmt(x)))

function parseFrac(s) {
  s = String(s).trim()
  let m
  if ((m = /^(-)?(\d+)\s+(\d+)\/(\d+)$/.exec(s))) { // mixed: 1 1/2
    const sign = m[1] ? -1 : 1
    return M.reduceFrac(sign * (+m[2] * +m[4] + +m[3]), +m[4])
  }
  if ((m = /^(-?\d+)\s*\/\s*(-?\d+)$/.exec(s))) return M.reduceFrac(+m[1], +m[2])
  if (/^-?\d*\.?\d+$/.test(s)) return M.toFraction(Number(s))
  throw new M.CalcError('Write fractions like 3/4, 1 1/2 or 0.75')
}

export default [
  {
    id: 'fraction', title: 'Fraction calculator', group: G, keywords: 'fractions mixed numbers add subtract multiply divide simplify',
    desc: 'Add, subtract, multiply or divide fractions and mixed numbers.',
    fields: [F.text('a', 'First fraction', '1 1/2'), F.sel('op', 'Operation', [['+', '+ add'], ['-', '− subtract'], ['*', '× multiply'], ['/', '÷ divide']]), F.text('b', 'Second fraction', '3/4')],
    run(v) {
      const r = M.fracOp(parseFrac(v.a), parseFrac(v.b), v.op)
      return [row('Result', r[1] === 1 ? String(r[0]) : r[0] + '/' + r[1], { primary: true }), row('Mixed number', M.mixed(r)), row('Decimal', r[0] / r[1])]
    },
  },
  {
    id: 'decimal-fraction', title: 'Decimal ↔ fraction', group: G, keywords: 'convert decimal to fraction simplify reduce',
    desc: 'Turn a decimal into the simplest fraction, or simplify a fraction.',
    fields: [F.text('x', 'Decimal or fraction', '0.875')],
    run(v) {
      const f = parseFrac(v.x)
      return [row('Fraction', f[1] === 1 ? String(f[0]) : f[0] + '/' + f[1], { primary: true }), row('Mixed number', M.mixed(f)), row('Decimal', f[0] / f[1]), row('Percent', fmt((f[0] / f[1]) * 100) + '%')]
    },
  },
  {
    id: 'statistics', title: 'Statistics', group: G, keywords: 'mean median mode standard deviation variance average range quartile',
    desc: 'Mean, median, mode, standard deviation, variance and more from a list of numbers.',
    fields: [F.area('list', 'Numbers (comma, space or line separated)', '2, 4, 4, 4, 5, 5, 7, 9')],
    run(v) {
      const s = M.stats(parseList(v.list))
      return [
        row('Mean (average)', s.mean, { primary: true }), row('Median', s.median), row('Mode', s.modes.length ? s.modes.map((x) => fmt(x)).join(', ') : 'none'),
        row('Count', s.count), row('Sum', s.sum), row('Min', s.min), row('Max', s.max), row('Range', s.range),
        row('Population std dev (σ)', s.popSd), row('Sample std dev (s)', s.sampleSd), row('Population variance', s.popVar), row('Sample variance', s.sampleVar),
        row('Q1 / Q3', fmt(s.q1) + ' / ' + fmt(s.q3)), row('Geometric mean', s.geoMean), row('Sum of squares', s.sumSquares),
        row('Sorted', s.sorted.map((x) => fmt(x)).join(', ')),
      ]
    },
  },
  {
    id: 'zscore', title: 'Z-score & normal probability', group: G, keywords: 'z score percentile normal distribution standard deviation probability bell curve',
    desc: 'Standard score and percentile for a value in a normal distribution.',
    fields: [F.num('x', 'Value (x)', 85), F.num('mu', 'Mean (μ)', 70), F.num('sd', 'Standard deviation (σ)', 10)],
    run(v) {
      req(v.x, v.mu, v.sd); check(v.sd > 0, 'Standard deviation must be positive')
      const z = (v.x - v.mu) / v.sd
      const p = M_normal(z)
      return [row('Z-score', z, { primary: true }), row('P(X < x)', fmt(p * 100, { digits: 6 }) + '%'), row('P(X > x)', fmt((1 - p) * 100, { digits: 6 }) + '%'), row('Percentile', fmt(p * 100, { digits: 4 }))]
    },
  },
  {
    id: 'linear', title: 'Linear equation solver', group: G, keywords: 'solve ax + b = c algebra',
    desc: 'Solve a·x + b = c.',
    fields: [F.num('a', 'a', 3), F.num('b', 'b', 4), F.num('c', 'c', 19)],
    run(v) {
      req(v.a, v.b, v.c)
      const r = M.solveLinear(v.a, v.b, v.c)
      if (r.all) return [row('x', 'Every number is a solution', { primary: true })]
      if (r.none) return [row('x', 'No solution', { primary: true })]
      return [row('x', r.x, { primary: true }), row('Check', fmt(v.a) + '·' + fmt(r.x) + ' + ' + fmt(v.b) + ' = ' + fmt(v.a * r.x + v.b))]
    },
  },
  {
    id: 'quadratic', title: 'Quadratic equation solver', group: G, keywords: 'ax^2 + bx + c = 0 roots discriminant vertex parabola complex',
    desc: 'Solve a·x² + b·x + c = 0, including complex roots.',
    fields: [F.num('a', 'a', 1), F.num('b', 'b', -3), F.num('c', 'c', 2)],
    run(v) {
      req(v.a, v.b, v.c)
      const r = M.solveQuadratic(v.a, v.b, v.c)
      if (r.linear) return [row('Note', 'a = 0, so this is linear'), row('x', r.all ? 'Every number' : r.none ? 'No solution' : fmt(r.x), { primary: true })]
      const out = []
      if (r.real) r.real.forEach((x, i) => out.push(row(r.real.length === 1 ? 'x (double root)' : 'x' + (i + 1), x, { primary: true })))
      else r.complex.forEach((z, i) => out.push(row('x' + (i + 1), cplx(z), { primary: true })))
      const h = -v.b / (2 * v.a)
      out.push(row('Discriminant', r.disc), row('Vertex', '(' + fmt(h) + ', ' + fmt(v.a * h * h + v.b * h + v.c) + ')'), row('Axis of symmetry', 'x = ' + fmt(h)))
      return out
    },
  },
  {
    id: 'cubic', title: 'Cubic equation solver', group: G, keywords: 'ax^3 + bx^2 + cx + d = 0 roots third degree polynomial',
    desc: 'Solve a·x³ + b·x² + c·x + d = 0.',
    fields: [F.num('a', 'a', 1), F.num('b', 'b', -6), F.num('c', 'c', 11), F.num('d', 'd', -6)],
    run(v) {
      req(v.a, v.b, v.c, v.d)
      const r = M.solveCubic(v.a, v.b, v.c, v.d)
      const out = []
      ;(r.real || []).forEach((x, i) => out.push(row('Real root ' + (i + 1), x, { primary: true })))
      ;(r.complex || []).forEach((z, i) => out.push(row('Complex root ' + (i + 1), cplx(z))))
      if (r.x !== undefined) out.push(row('x', r.x, { primary: true }))
      return out
    },
  },
  {
    id: 'system2', title: '2×2 system of equations', group: G, keywords: 'simultaneous linear equations two unknowns x y cramer',
    desc: 'a₁x + b₁y = c₁ and a₂x + b₂y = c₂',
    fields: [F.num('a1', 'a₁', 2), F.num('b1', 'b₁', 3), F.num('c1', 'c₁', 8), F.num('a2', 'a₂', 1), F.num('b2', 'b₂', -1), F.num('c2', 'c₂', -1)],
    run(v) {
      req(v.a1, v.b1, v.c1, v.a2, v.b2, v.c2)
      const [x, y] = M.solveSystem([[v.a1, v.b1], [v.a2, v.b2]], [v.c1, v.c2])
      return [row('x', x, { primary: true }), row('y', y, { primary: true }), row('Determinant', v.a1 * v.b2 - v.a2 * v.b1)]
    },
  },
  {
    id: 'system3', title: '3×3 system of equations', group: G, keywords: 'simultaneous linear equations three unknowns x y z gaussian elimination',
    desc: 'Solve three linear equations in x, y, z.',
    fields: [
      F.num('a1', 'a₁', 1), F.num('b1', 'b₁', 1), F.num('c1', 'c₁', 1), F.num('d1', '= d₁', 6),
      F.num('a2', 'a₂', 0), F.num('b2', 'b₂', 2), F.num('c2', 'c₂', 5), F.num('d2', '= d₂', -4),
      F.num('a3', 'a₃', 2), F.num('b3', 'b₃', 5), F.num('c3', 'c₃', -1), F.num('d3', '= d₃', 27),
    ],
    cols: 4,
    run(v) {
      req(v.a1, v.b1, v.c1, v.d1, v.a2, v.b2, v.c2, v.d2, v.a3, v.b3, v.c3, v.d3)
      const [x, y, z] = M.solveSystem([[v.a1, v.b1, v.c1], [v.a2, v.b2, v.c2], [v.a3, v.b3, v.c3]], [v.d1, v.d2, v.d3])
      return [row('x', x, { primary: true }), row('y', y, { primary: true }), row('z', z, { primary: true })]
    },
  },
  {
    id: 'matrix', title: 'Matrix calculator', group: G, keywords: 'matrix determinant inverse transpose multiply add subtract linear algebra',
    desc: 'One row per line, numbers separated by spaces or commas.',
    fields: [
      F.area('A', 'Matrix A', '1 2\n3 4'), F.area('B', 'Matrix B (for two-matrix operations)', '5 6\n7 8'),
      F.sel('op', 'Operation', [['mul', 'A × B'], ['add', 'A + B'], ['sub', 'A − B'], ['det', 'det(A)'], ['inv', 'A⁻¹ (inverse)'], ['tr', 'Aᵀ (transpose)'], ['trace', 'trace(A)'], ['scalar', 'k · A']]),
      F.num('k', 'k (scalar)', 2, { show: (v) => v.op === 'scalar' }),
    ],
    run(v) {
      const A = M.parseMatrix(v.A)
      const needB = ['mul', 'add', 'sub'].includes(v.op)
      const B = needB ? M.parseMatrix(v.B) : null
      let R
      switch (v.op) {
        case 'mul': R = M.matMul(A, B); break
        case 'add': R = M.matAdd(A, B); break
        case 'sub': R = M.matAdd(A, B, -1); break
        case 'det': return [row('det(A)', M.det(A), { primary: true })]
        case 'trace': check(A.length === A[0].length, 'Trace needs a square matrix'); return [row('trace(A)', A.reduce((s, r, i) => s + r[i], 0), { primary: true })]
        case 'inv': R = M.inverse(A); break
        case 'tr': R = M.transpose(A); break
        case 'scalar': req(v.k); R = A.map((r) => r.map((x) => x * v.k)); break
      }
      return { rows: [row('Size', R.length + ' × ' + R[0].length)], matrix: matRows(R) }
    },
  },
  {
    id: 'base-convert', title: 'Number base converter', group: G, keywords: 'binary octal decimal hexadecimal base 2 8 10 16 36 radix convert',
    desc: 'Convert whole numbers between any bases from 2 to 36 (arbitrary size).',
    fields: [F.text('n', 'Number', '255'), F.num('from', 'From base', 10, { min: 2, max: 36 }), F.num('to', 'To base', 2, { min: 2, max: 36 })],
    run(v) {
      req(v.from, v.to)
      const dec = M.convertBase(v.n, v.from, 10)
      return [row('Base ' + v.to, M.convertBase(v.n, v.from, v.to), { primary: true }), row('Binary', M.convertBase(dec, 10, 2)), row('Octal', M.convertBase(dec, 10, 8)), row('Decimal', dec), row('Hexadecimal', M.convertBase(dec, 10, 16))]
    },
  },
  {
    id: 'gcd-lcm', title: 'GCD & LCM', group: G, keywords: 'greatest common divisor factor least common multiple hcf',
    desc: 'Greatest common divisor and least common multiple of a list of integers.',
    fields: [F.text('list', 'Integers', '12, 18, 30')],
    run(v) {
      const xs = parseList(v.list)
      check(xs.length >= 2 && xs.every(Number.isInteger), 'Enter at least two whole numbers')
      return [row('GCD', M.gcdList(xs), { primary: true }), row('LCM', M.lcmList(xs), { primary: true })]
    },
  },
  {
    id: 'prime', title: 'Prime checker & factorization', group: G, keywords: 'prime number factors factorization divisors composite',
    desc: 'Is it prime? Prime factorization, divisors, next and previous primes.',
    fields: [F.num('n', 'Whole number', 360)],
    run(v) {
      req(v.n); check(Number.isSafeInteger(v.n) && v.n >= 2, 'Enter a whole number ≥ 2')
      const f = M.factorize(v.n)
      const sup = (e) => (e === 1 ? '' : String(e).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]))
      let next = v.n + 1; while (next <= Number.MAX_SAFE_INTEGER && !M.isPrime(next)) next++
      let prev = v.n - 1; while (prev >= 2 && !M.isPrime(prev)) prev--
      const nextOk = next <= Number.MAX_SAFE_INTEGER
      const out = [
        row('Prime?', M.isPrime(v.n) ? 'Yes, ' + v.n.toLocaleString('en-US') + ' is prime' : 'No, it is composite', { primary: true }),
        row('Prime factorization', f.map(([p, e]) => p + sup(e)).join(' × ')),
        row('Number of divisors', f.reduce((a, [, e]) => a * (e + 1), 1)),
      ]
      if (v.n <= 1e9) {
        const d = M.divisors(v.n)
        out.push(row('Sum of divisors', d.reduce((a, b) => a + b, 0)))
        if (d.length <= 200) out.push(row('Divisors', d.join(', ')))
      }
      out.push(row('Next prime', nextOk ? next : 'beyond 9,007,199,254,740,991'), row('Previous prime', prev >= 2 ? fmt(prev) : 'none'))
      return out
    },
  },
  {
    id: 'combinatorics', title: 'Permutations & combinations', group: G, keywords: 'nPr nCr choose factorial arrangements combinations with repetition',
    desc: 'Ways to choose or arrange r items from n.',
    fields: [F.num('n', 'n (total items)', 10), F.num('r', 'r (chosen)', 3)],
    run(v) {
      req(v.n, v.r)
      return [row('Combinations nCr', M.nCr(v.n, v.r), { primary: true }), row('Permutations nPr', M.nPr(v.n, v.r), { primary: true }),
        row('Combinations with repetition', M.nCr(v.n + v.r - 1, v.r)), row('Permutations with repetition (nʳ)', v.n ** v.r), row('n!', M.factorial(v.n))]
    },
  },
  {
    id: 'logarithm', title: 'Logarithm', group: G, keywords: 'log ln natural log base 10 base 2 antilog',
    desc: 'Logarithm of x in any base.',
    fields: [F.num('x', 'x', 1024), F.num('b', 'Base', 2)],
    run(v) {
      req(v.x, v.b); check(v.x > 0, 'x must be positive'); check(v.b > 0 && v.b !== 1, 'Base must be positive and not 1')
      return [row('log_' + fmt(v.b) + '(' + fmt(v.x) + ')', Math.log(v.x) / Math.log(v.b), { primary: true }), row('ln(x)', Math.log(v.x)), row('log₁₀(x)', Math.log10(v.x)), row('log₂(x)', Math.log2(v.x)), row('Antilog: b^x', v.b ** v.x)]
    },
  },
  {
    id: 'power-root', title: 'Powers & roots', group: G, keywords: 'exponent power nth root square root cube root',
    desc: 'xⁿ and the n-th root of x.',
    fields: [F.num('x', 'x', 27), F.num('n', 'n', 3)],
    run(v) {
      req(v.x, v.n)
      let root
      if (v.x < 0 && Number.isInteger(v.n) && Math.abs(v.n % 2) === 1) root = -Math.pow(-v.x, 1 / v.n)
      else root = v.x < 0 ? NaN : Math.pow(v.x, 1 / v.n)
      return [row('xⁿ', v.x ** v.n, { primary: true }), row('n-th root of x', Number.isNaN(root) ? 'Not a real number' : fmt(root), { primary: true }), row('x²', v.x * v.x), row('√x', v.x >= 0 ? fmt(Math.sqrt(v.x)) : 'Not real'), row('1/x', v.x === 0 ? 'Undefined' : fmt(1 / v.x))]
    },
  },
  {
    id: 'sci-notation', title: 'Scientific notation', group: G, keywords: 'scientific engineering e notation exponent standard form',
    desc: 'Scientific, engineering and E notation.',
    fields: [F.text('x', 'Number', '0.000045678')],
    run(v) {
      const x = Number(String(v.x).replace(/[,\s]/g, '').replace(/×10\^/, 'e'))
      req(x)
      if (x === 0) return [row('Scientific', '0', { primary: true })]
      const e = Math.floor(Math.log10(Math.abs(x)))
      const m = Number((x / 10 ** e).toPrecision(12))
      const ee = Math.floor(e / 3) * 3
      return [row('Scientific', fmt(m) + ' × 10^' + e, { primary: true }), row('E notation', fmt(m) + 'e' + e), row('Engineering', fmt(Number((x / 10 ** ee).toPrecision(12))) + ' × 10^' + ee), row('Decimal', x.toLocaleString('en-US', { maximumFractionDigits: 20 }))]
    },
  },
  {
    id: 'rounding', title: 'Rounding & significant figures', group: G, keywords: 'round decimal places significant figures sig figs nearest',
    desc: 'Round to decimal places or significant figures.',
    fields: [F.num('x', 'Number', 3.14159265), F.num('d', 'Decimal places', 2), F.num('s', 'Significant figures', 3)],
    run(v) {
      req(v.x)
      const out = []
      if (given(v.d)) {
        check(Number.isInteger(v.d) && v.d >= 0 && v.d <= 15, 'Decimal places: 0–15')
        const f = 10 ** v.d
        const half = (x) => Math.sign(x) * Math.round(Math.abs(x) * f + 1e-9) / f
        const r = (x) => Math.round(x * f) / f
        const bank = (x) => { const y = x * f, fl = Math.floor(y), diff = y - fl; const k = Math.abs(diff - 0.5) < 1e-9 ? (fl % 2 === 0 ? fl : fl + 1) : Math.round(y); return k / f }
        out.push(row('Round half away from zero', half(v.x).toFixed(v.d), { primary: true }), row('Round half up', r(v.x).toFixed(v.d)), row("Banker's rounding (half even)", bank(v.x).toFixed(v.d)),
          row('Round up (ceiling)', (Math.ceil(v.x * f - 1e-9) / f).toFixed(v.d)), row('Round down (floor)', (Math.floor(v.x * f + 1e-9) / f).toFixed(v.d)), row('Truncate', (Math.trunc(v.x * f) / f).toFixed(v.d)))
      }
      if (given(v.s)) { check(v.s >= 1 && v.s <= 21, 'Significant figures: 1–21'); out.push(row(v.s + ' significant figures', Number(v.x.toPrecision(v.s)).toString())) }
      return out
    },
  },
  {
    id: 'percent-error', title: 'Percent error', group: G, keywords: 'percentage error experimental theoretical accuracy',
    desc: '|measured − actual| ÷ |actual| × 100',
    fields: [F.num('m', 'Measured (experimental)', 9.6), F.num('a', 'Actual (theoretical)', 9.81)],
    run(v) { req(v.m, v.a); check(v.a !== 0, 'Actual value cannot be 0'); return [row('Percent error', fmt((Math.abs(v.m - v.a) / Math.abs(v.a)) * 100) + '%', { primary: true }), row('Absolute error', Math.abs(v.m - v.a))] },
  },
  {
    id: 'pythagorean', title: 'Pythagorean theorem', group: G, keywords: 'right triangle hypotenuse legs a^2 + b^2 = c^2',
    desc: 'Leave the unknown side blank.',
    fields: [F.num('a', 'Leg a', 3), F.num('b', 'Leg b', 4), F.num('c', 'Hypotenuse c', '')],
    run(v) {
      let { a, b, c } = v
      const k = [a, b, c].filter(given).length
      check(k === 2, 'Fill in exactly two sides')
      if (!given(c)) c = Math.hypot(a, b)
      else if (!given(a)) { check(c > b, 'Hypotenuse must be the longest side'); a = Math.sqrt(c * c - b * b) } else { check(c > a, 'Hypotenuse must be the longest side'); b = Math.sqrt(c * c - a * a) }
      return [row('a', a), row('b', b), row('c', c, { primary: true }), row('Area', (a * b) / 2), row('Perimeter', a + b + c), row('Angle A', fmt((Math.atan2(a, b) * 180) / Math.PI) + '°'), row('Angle B', fmt((Math.atan2(b, a) * 180) / Math.PI) + '°')]
    },
  },
  {
    id: 'triangle', title: 'Triangle solver (3 sides)', group: G, keywords: 'triangle area heron angles law of cosines perimeter scalene isosceles',
    desc: 'Angles, area and type from three side lengths.',
    fields: [F.num('a', 'Side a', 5), F.num('b', 'Side b', 6), F.num('c', 'Side c', 7)],
    run(v) {
      const { a, b, c } = v
      req(a, b, c); check(a > 0 && b > 0 && c > 0 && a + b > c && a + c > b && b + c > a, 'These sides cannot form a triangle')
      const s = (a + b + c) / 2
      const area = Math.sqrt(s * (s - a) * (s - b) * (s - c))
      const ang = (x, y, z) => (Math.acos((y * y + z * z - x * x) / (2 * y * z)) * 180) / Math.PI
      const A = ang(a, b, c), B = ang(b, a, c), Cc = 180 - A - B
      const maxA = Math.max(A, B, Cc)
      const type = (a === b && b === c ? 'Equilateral' : a === b || b === c || a === c ? 'Isosceles' : 'Scalene') + ', ' + (Math.abs(maxA - 90) < 1e-9 ? 'right' : maxA > 90 ? 'obtuse' : 'acute')
      return [row('Area', area, { primary: true }), row('Perimeter', 2 * s), row('Angle A', fmt(A) + '°'), row('Angle B', fmt(B) + '°'), row('Angle C', fmt(Cc) + '°'), row('Type', type), row('Inradius', area / s), row('Circumradius', (a * b * c) / (4 * area))]
    },
  },
  {
    id: 'circle', title: 'Circle', group: G, keywords: 'circle radius diameter circumference area pi',
    desc: 'Enter any one measurement.',
    fields: [F.sel('given', 'I know the', [['r', 'Radius'], ['d', 'Diameter'], ['C', 'Circumference'], ['A', 'Area']]), F.num('x', 'Value', 5)],
    run(v) {
      req(v.x); check(v.x >= 0, 'Must be non-negative')
      const r = { r: v.x, d: v.x / 2, C: v.x / (2 * Math.PI), A: Math.sqrt(v.x / Math.PI) }[v.given]
      return [row('Radius', r), row('Diameter', 2 * r), row('Circumference', 2 * Math.PI * r), row('Area', Math.PI * r * r, { primary: true })]
    },
  },
  {
    id: 'area-shapes', title: 'Area of shapes', group: G, keywords: 'area rectangle square triangle trapezoid parallelogram ellipse sector rhombus polygon',
    desc: 'Area and perimeter of common 2-D shapes.',
    fields: [
      F.sel('shape', 'Shape', [['rect', 'Rectangle'], ['square', 'Square'], ['tri', 'Triangle (base & height)'], ['trap', 'Trapezoid'], ['para', 'Parallelogram'], ['ellipse', 'Ellipse'], ['sector', 'Circle sector'], ['poly', 'Regular polygon']]),
      F.num('a', 'Length / base / side / semi-axis a / radius', 10), F.num('b', 'Width / height / top base / semi-axis b / angle° / sides', 5, { show: (v) => v.shape !== 'square' }),
      F.num('h', 'Height (trapezoid)', 4, { show: (v) => v.shape === 'trap' }),
    ],
    run(v) {
      const { a, b, h } = v
      req(a)
      switch (v.shape) {
        case 'rect': req(b); return [row('Area', a * b, { primary: true }), row('Perimeter', 2 * (a + b)), row('Diagonal', Math.hypot(a, b))]
        case 'square': return [row('Area', a * a, { primary: true }), row('Perimeter', 4 * a), row('Diagonal', a * Math.SQRT2)]
        case 'tri': req(b); return [row('Area', (a * b) / 2, { primary: true })]
        case 'trap': req(b, h); return [row('Area', ((a + b) / 2) * h, { primary: true })]
        case 'para': req(b); return [row('Area', a * b, { primary: true })]
        case 'ellipse': { req(b); const p = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); return [row('Area', Math.PI * a * b, { primary: true }), row('Perimeter (Ramanujan approx.)', p)] }
        case 'sector': req(b); return [row('Area', (b / 360) * Math.PI * a * a, { primary: true }), row('Arc length', (b / 360) * 2 * Math.PI * a)]
        case 'poly': { req(b); check(Number.isInteger(b) && b >= 3, 'A polygon needs 3 or more sides'); return [row('Area', (b * a * a) / (4 * Math.tan(Math.PI / b)), { primary: true }), row('Perimeter', b * a), row('Interior angle', fmt(((b - 2) * 180) / b) + '°')] }
      }
    },
  },
  {
    id: 'volume-shapes', title: 'Volume & surface area', group: G, keywords: 'volume surface area cube sphere cylinder cone pyramid prism box',
    desc: 'Volume and surface area of common solids.',
    fields: [
      F.sel('shape', 'Solid', [['cube', 'Cube'], ['box', 'Rectangular box'], ['sphere', 'Sphere'], ['cyl', 'Cylinder'], ['cone', 'Cone'], ['pyr', 'Square pyramid'], ['hemi', 'Hemisphere']]),
      F.num('a', 'Side / length / radius', 3), F.num('b', 'Width / height', 4, { show: (v) => ['box', 'cyl', 'cone', 'pyr'].includes(v.shape) }), F.num('c', 'Height (box)', 5, { show: (v) => v.shape === 'box' }),
    ],
    run(v) {
      const { a, b, c } = v
      req(a)
      const P = Math.PI
      switch (v.shape) {
        case 'cube': return [row('Volume', a ** 3, { primary: true }), row('Surface area', 6 * a * a)]
        case 'box': req(b, c); return [row('Volume', a * b * c, { primary: true }), row('Surface area', 2 * (a * b + b * c + a * c)), row('Space diagonal', Math.hypot(a, b, c))]
        case 'sphere': return [row('Volume', (4 / 3) * P * a ** 3, { primary: true }), row('Surface area', 4 * P * a * a)]
        case 'hemi': return [row('Volume', (2 / 3) * P * a ** 3, { primary: true }), row('Surface area (incl. base)', 3 * P * a * a)]
        case 'cyl': req(b); return [row('Volume', P * a * a * b, { primary: true }), row('Surface area', 2 * P * a * (a + b)), row('Lateral area', 2 * P * a * b)]
        case 'cone': { req(b); const s = Math.hypot(a, b); return [row('Volume', (P * a * a * b) / 3, { primary: true }), row('Surface area', P * a * (a + s)), row('Slant height', s)] }
        case 'pyr': { req(b); const s = Math.hypot(a / 2, b); return [row('Volume', (a * a * b) / 3, { primary: true }), row('Surface area', a * a + 2 * a * s), row('Slant height', s)] }
      }
    },
  },
  {
    id: 'distance-slope', title: 'Distance, midpoint & slope', group: G, keywords: 'coordinate geometry two points line equation slope intercept distance formula',
    desc: 'Between points (x₁, y₁) and (x₂, y₂).',
    fields: [F.num('x1', 'x₁', 1), F.num('y1', 'y₁', 2), F.num('x2', 'x₂', 4), F.num('y2', 'y₂', 6)],
    run(v) {
      req(v.x1, v.y1, v.x2, v.y2)
      const dx = v.x2 - v.x1, dy = v.y2 - v.y1
      const out = [row('Distance', Math.hypot(dx, dy), { primary: true }), row('Midpoint', '(' + fmt((v.x1 + v.x2) / 2) + ', ' + fmt((v.y1 + v.y2) / 2) + ')')]
      if (dx === 0) out.push(row('Slope', 'Undefined (vertical)'), row('Line', 'x = ' + fmt(v.x1)))
      else { const m = dy / dx, c = v.y1 - m * v.x1; out.push(row('Slope', m), row('Line', 'y = ' + fmt(m) + 'x ' + (c < 0 ? '− ' : '+ ') + fmt(Math.abs(c))), row('Angle', fmt((Math.atan(m) * 180) / Math.PI) + '°')) }
      return out
    },
  },
  {
    id: 'sequence', title: 'Arithmetic & geometric sequences', group: G, keywords: 'sequence series nth term sum arithmetic progression geometric progression',
    desc: 'n-th term and sum of the first n terms.',
    fields: [F.sel('type', 'Type', [['a', 'Arithmetic (add d)'], ['g', 'Geometric (multiply by r)']]), F.num('a1', 'First term', 2), F.num('d', 'Common difference d / ratio r', 3), F.num('n', 'n', 10)],
    run(v) {
      req(v.a1, v.d, v.n); check(Number.isInteger(v.n) && v.n >= 1, 'n must be a positive whole number')
      let an, sn
      if (v.type === 'a') { an = v.a1 + (v.n - 1) * v.d; sn = (v.n / 2) * (v.a1 + an) } else { an = v.a1 * v.d ** (v.n - 1); sn = v.d === 1 ? v.a1 * v.n : (v.a1 * (1 - v.d ** v.n)) / (1 - v.d) }
      const first = []
      for (let i = 0; i < Math.min(v.n, 8); i++) first.push(fmt(v.type === 'a' ? v.a1 + i * v.d : v.a1 * v.d ** i))
      const out = [row('n-th term', an, { primary: true }), row('Sum of first n terms', sn), row('First terms', first.join(', ') + (v.n > 8 ? ', …' : ''))]
      if (v.type === 'g' && Math.abs(v.d) < 1) out.push(row('Infinite sum', v.a1 / (1 - v.d)))
      return out
    },
  },
  {
    id: 'proportion', title: 'Proportion solver', group: G, keywords: 'ratio proportion cross multiply rule of three a/b = c/x',
    desc: 'Solve a / b = c / x.',
    fields: [F.num('a', 'a', 3), F.num('b', 'b', 4), F.num('c', 'c', 15)],
    run(v) { req(v.a, v.b, v.c); check(v.a !== 0, 'a cannot be 0'); return [row('x', (v.b * v.c) / v.a, { primary: true })] },
  },
]

function M_normal(z) {
  // high-accuracy normal CDF via complementary error function (W. J. Cody style rational approx. not needed; use series/continued fraction)
  const t = Math.abs(z) / Math.SQRT2
  // erfc via Numerical Recipes Chebyshev approximation (fractional error < 1.2e-7)
  const u = 1 / (1 + 0.5 * t)
  const erfc = u * Math.exp(-t * t - 1.26551223 + u * (1.00002368 + u * (0.37409196 + u * (0.09678418 + u * (-0.18628806 + u * (0.27886807 + u * (-1.13520398 + u * (1.48851587 + u * (-0.82215223 + u * 0.17087277)))))))))
  return z >= 0 ? 1 - erfc / 2 : erfc / 2
}
