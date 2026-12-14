// Safe expression parser/evaluator (recursive descent). Never uses eval().
import { CalcError, factorial, nPr, nCr, gcdList, lcmList } from './math.js'

export const CONSTANTS = {
  pi: Math.PI, 'π': Math.PI, e: Math.E, tau: 2 * Math.PI, 'τ': 2 * Math.PI,
  phi: (1 + Math.sqrt(5)) / 2, 'φ': (1 + Math.sqrt(5)) / 2,
}

const ANGLE = { deg: Math.PI / 180, rad: 1, grad: Math.PI / 200 }

function snap(x) { return Math.abs(x) < 1e-15 ? 0 : x }

function trig(name, x, mode) {
  if (mode === 'deg' || mode === 'grad') {
    const full = mode === 'deg' ? 360 : 400
    const r = ((x % full) + full) % full
    const q = full / 4
    if (r % q === 0) {
      const k = r / q // 0,1,2,3 quarter turns
      const s = [0, 1, 0, -1][k], c = [1, 0, -1, 0][k]
      if (name === 'sin') return s
      if (name === 'cos') return c
      if (name === 'tan') { if (c === 0) throw new CalcError('tan is undefined here'); return s / c }
    }
  }
  const a = x * ANGLE[mode]
  const v = name === 'sin' ? Math.sin(a) : name === 'cos' ? Math.cos(a) : Math.tan(a)
  if (name === 'tan' && Math.abs(Math.cos(a)) < 1e-15) throw new CalcError('tan is undefined here')
  return snap(v)
}
function inv(fn, x, mode) {
  if ((fn === Math.asin || fn === Math.acos) && (x < -1 || x > 1)) throw new CalcError('Input must be between -1 and 1')
  return fn(x) / ANGLE[mode]
}
function need(cond, msg) { if (!cond) throw new CalcError(msg) }

const FUNCS = {
  sin: (m, x) => trig('sin', x, m), cos: (m, x) => trig('cos', x, m), tan: (m, x) => trig('tan', x, m),
  sec: (m, x) => 1 / trig('cos', x, m), csc: (m, x) => 1 / trig('sin', x, m), cot: (m, x) => 1 / trig('tan', x, m),
  asin: (m, x) => inv(Math.asin, x, m), acos: (m, x) => inv(Math.acos, x, m), atan: (m, x) => inv(Math.atan, x, m),
  arcsin: (m, x) => inv(Math.asin, x, m), arccos: (m, x) => inv(Math.acos, x, m), arctan: (m, x) => inv(Math.atan, x, m),
  atan2: (m, y, x) => Math.atan2(y, x) / ANGLE[m],
  sinh: (m, x) => Math.sinh(x), cosh: (m, x) => Math.cosh(x), tanh: (m, x) => Math.tanh(x),
  asinh: (m, x) => Math.asinh(x), acosh: (m, x) => { need(x >= 1, 'acosh needs x ≥ 1'); return Math.acosh(x) },
  atanh: (m, x) => { need(x > -1 && x < 1, 'atanh needs -1 < x < 1'); return Math.atanh(x) },
  sqrt: (m, x) => { need(x >= 0, 'Square root of a negative number'); return Math.sqrt(x) },
  cbrt: (m, x) => Math.cbrt(x),
  root: (m, x, n) => {
    need(n !== 0, 'Zeroth root is undefined')
    if (x < 0) { need(Number.isInteger(n) && Math.abs(n % 2) === 1, 'Even root of a negative number'); return -Math.pow(-x, 1 / n) }
    return Math.pow(x, 1 / n)
  },
  ln: (m, x) => { need(x > 0, 'Logarithm needs a positive number'); return Math.log(x) },
  log: (m, x, b) => {
    need(x > 0, 'Logarithm needs a positive number')
    if (b === undefined) return Math.log10(x)
    need(b > 0 && b !== 1, 'Log base must be positive and not 1')
    return Math.log(x) / Math.log(b)
  },
  log10: (m, x) => { need(x > 0, 'Logarithm needs a positive number'); return Math.log10(x) },
  log2: (m, x) => { need(x > 0, 'Logarithm needs a positive number'); return Math.log2(x) },
  exp: (m, x) => Math.exp(x), abs: (m, x) => Math.abs(x),
  floor: (m, x) => Math.floor(x), ceil: (m, x) => Math.ceil(x), trunc: (m, x) => Math.trunc(x),
  round: (m, x, d = 0) => { need(Number.isInteger(d) && d >= 0 && d <= 100, 'round: digits must be a whole number from 0 to 100'); const k = 10 ** Math.min(d, 15); return d > 15 ? x : Math.round(x * k) / k }, sign: (m, x) => Math.sign(x),
  fact: (m, x) => factorial(x), nPr: (m, n, r) => nPr(n, r), nCr: (m, n, r) => nCr(n, r),
  npr: (m, n, r) => nPr(n, r), ncr: (m, n, r) => nCr(n, r),
  gcd: (m, ...xs) => gcdList(xs), lcm: (m, ...xs) => lcmList(xs),
  min: (m, ...xs) => Math.min(...xs), max: (m, ...xs) => Math.max(...xs),
  mean: (m, ...xs) => xs.reduce((a, b) => a + b, 0) / xs.length, avg: (m, ...xs) => xs.reduce((a, b) => a + b, 0) / xs.length,
  sum: (m, ...xs) => xs.reduce((a, b) => a + b, 0),
  mod: (m, a, b) => mod(a, b), hypot: (m, ...xs) => Math.hypot(...xs),
  deg: (m, x) => (x * 180) / Math.PI, rad: (m, x) => (x * Math.PI) / 180,
}
const ARITY = { atan2: [2, 2], root: [2, 2], log: [1, 2], round: [1, 2], nPr: [2, 2], nCr: [2, 2], npr: [2, 2], ncr: [2, 2], mod: [2, 2] }
const VARIADIC = new Set(['gcd', 'lcm', 'min', 'max', 'mean', 'avg', 'sum', 'hypot'])
export const FUNCTION_NAMES = Object.keys(FUNCS)

function mod(a, b) {
  if (b === 0) throw new CalcError('Modulo by zero')
  return a - b * Math.floor(a / b)
}

export function tokenize(src) {
  const s = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-').replace(/\*\*/g, '^')
  const out = []
  let i = 0
  while (i < s.length) {
    const c = s[i]
    if (/\s/.test(c)) { i++; continue }
    if (/[0-9.]/.test(c)) {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i))
      if (!m) throw new CalcError('Unexpected "' + c + '"')
      out.push({ t: 'num', v: Number.parseFloat(m[0]) })
      i += m[0].length
      continue
    }
    const id = /^[a-zA-Zπτφ_][a-zA-Z0-9_]*/.exec(s.slice(i))
    if (id) { out.push({ t: 'id', v: id[0] }); i += id[0].length; continue }
    if ('+-*/^()!%,√'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue }
    throw new CalcError('Unexpected "' + c + '"')
  }
  return out
}

/**
 * Evaluate a math expression.
 * @param {string} src
 * @param {{angle?: 'deg'|'rad'|'grad', vars?: Record<string, number>}} ctx
 */
export function evaluate(src, ctx = {}) {
  const mode = ctx.angle || 'rad'
  const vars = ctx.vars || {}
  if (String(src).length > 2000) throw new CalcError('Expression is too long')
  const toks = tokenize(src)
  if (!toks.length) throw new CalcError('Empty expression')
  let p = 0
  const peek = () => toks[p]
  const isOp = (v) => peek() && peek().t === 'op' && peek().v === v
  const eat = (v) => { if (!isOp(v)) throw new CalcError(v === ')' ? 'Missing )' : 'Expected ' + v); p++ }

  function startsOperand(tk) {
    return tk && (tk.t === 'num' || (tk.t === 'id' && tk.v !== 'mod') || (tk.t === 'op' && (tk.v === '(' || tk.v === '√')))
  }
  function parseAdd() {
    let v = parseMul()
    while (isOp('+') || isOp('-')) {
      const o = toks[p++].v
      const start = p
      const r = parseMul()
      // "100 + 10%" means 100 + 10% of 100 (like a handheld calculator); a lone "10%" is just 0.1
      const isPercentLiteral = p - start === 2 && toks[start].t === 'num' && toks[start + 1].v === '%'
      const amount = isPercentLiteral ? v * r : r
      v = o === '+' ? v + amount : v - amount
    }
    return v
  }
  function parseMul() {
    let v = parseUnary()
    for (;;) {
      if (isOp('*')) { p++; v *= parseUnary() }
      else if (isOp('/')) { p++; const r = parseUnary(); if (r === 0) throw new CalcError('Cannot divide by zero'); v /= r }
      else if (peek() && peek().t === 'id' && peek().v === 'mod') { p++; v = mod(v, parseUnary()) }
      else if (startsOperand(peek())) v *= parsePow() // implicit multiplication: 2pi, 3(4), 2sin(30)
      else return v
    }
  }
  function parseUnary() {
    if (isOp('-')) { p++; return -parseUnary() }
    if (isOp('+')) { p++; return parseUnary() }
    return parsePow()
  }
  function parsePow() {
    const base = parsePostfix()
    if (isOp('^')) {
      p++
      const ex = parseUnary() // right associative
      const r = Math.pow(base, ex)
      if (Number.isNaN(r)) throw new CalcError('Result is not a real number')
      return r
    }
    return base
  }
  function parsePostfix() {
    let v = parsePrimary()
    for (;;) {
      if (isOp('!')) { p++; v = factorial(v) }
      else if (isOp('%')) { p++; v = v / 100 }
      else return v
    }
  }
  function parseArgs() {
    eat('(')
    const args = []
    if (isOp(')')) { p++; return args }
    args.push(parseAdd())
    while (isOp(',')) { p++; args.push(parseAdd()) }
    eat(')')
    return args
  }
  function parsePrimary() {
    const tk = peek()
    if (!tk) throw new CalcError('Unexpected end of expression')
    if (tk.t === 'num') { p++; return tk.v }
    if (tk.t === 'op' && tk.v === '(') { p++; const v = parseAdd(); if (peek()) eat(')'); return v }
    if (tk.t === 'op' && tk.v === '√') { p++; return FUNCS.sqrt(mode, parsePostfix()) }
    if (tk.t === 'id') {
      p++
      const name = tk.v
      if (Object.prototype.hasOwnProperty.call(FUNCS, name)) {
        if (!isOp('(')) throw new CalcError(name + ' needs parentheses, e.g. ' + name + '(30)')
        const args = parseArgs()
        const [lo, hi] = ARITY[name] || (VARIADIC.has(name) ? [1, Infinity] : [1, 1])
        if (args.length < lo || args.length > hi) throw new CalcError(name + ' takes ' + (lo === hi ? lo : lo + (hi === Infinity ? '+' : '–' + hi)) + ' argument' + (hi === 1 ? '' : 's'))
        return FUNCS[name](mode, ...args)
      }
      if (Object.prototype.hasOwnProperty.call(vars, name)) return vars[name]
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) return CONSTANTS[name]
      throw new CalcError('Unknown name "' + name + '"')
    }
    throw new CalcError('Unexpected "' + tk.v + '"')
  }

  let v
  try { v = parseAdd() } catch (e) {
    if (e instanceof RangeError) throw new CalcError('Expression is too deeply nested')
    throw e
  }
  if (p < toks.length) throw new CalcError('Unexpected "' + toks[p].v + '"')
  if (Number.isNaN(v)) throw new CalcError('Result is not a number')
  return v
}
