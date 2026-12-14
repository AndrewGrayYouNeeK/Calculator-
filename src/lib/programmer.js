// Programmer calculator: integer arithmetic with BigInt, fixed word sizes, two's complement.
import { CalcError } from './math.js'

const BASES = { 2: /[01]/, 8: /[0-7]/, 10: /[0-9]/, 16: /[0-9a-f]/i }

export function wrap(v, bits, signed) {
  const m = 1n << BigInt(bits)
  let r = ((v % m) + m) % m
  if (signed && r >= m >> 1n) r -= m
  return r
}

export function toBase(v, base, bits) {
  // negative numbers shown as two's complement bit pattern in non-decimal bases
  if (base !== 10 && v < 0n) v = wrap(v, bits, false)
  return v.toString(base).toUpperCase()
}

/** Group binary digits in nibbles for readability. */
export function groupBits(s) {
  return s.replace(/\B(?=([01]{4})+(?![01]))/g, ' ')
}

function tokenize(src, base) {
  const out = []
  const s = String(src).replace(/\s+/g, ' ')
  let i = 0
  const digit = BASES[base]
  while (i < s.length) {
    const c = s[i]
    if (c === ' ') { i++; continue }
    const two = s.slice(i, i + 2)
    if (two === '<<' || two === '>>') { out.push({ t: 'op', v: two }); i += 2; continue }
    const word = /^(AND|OR|XOR|NOT|NAND|NOR|MOD|LSH|RSH)\b/i.exec(s.slice(i))
    if (word) {
      const w = word[1].toUpperCase()
      const map = { AND: '&', OR: '|', XOR: '^', NOT: '~', MOD: '%', LSH: '<<', RSH: '>>', NAND: 'NAND', NOR: 'NOR' }
      out.push({ t: 'op', v: map[w] }); i += w.length; continue
    }
    if (digit.test(c)) {
      let j = i
      while (j < s.length && digit.test(s[j])) j++
      const txt = s.slice(i, j)
      out.push({ t: 'num', v: BigInt(base === 10 ? txt : (base === 16 ? '0x' : base === 8 ? '0o' : '0b') + txt) })
      i = j
      continue
    }
    if ('+-*/%&|^~()'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue }
    throw new CalcError('"' + c + '" is not valid in base ' + base)
  }
  return out
}

// precedence (low -> high): | , ^ , & , << >> , + - , * / %
const LEVELS = [['|', 'NOR'], ['^'], ['&', 'NAND'], ['<<', '>>'], ['+', '-'], ['*', '/', '%']]

export function progEval(src, { base = 10, bits = 64, signed = true } = {}) {
  const toks = tokenize(src, base)
  if (!toks.length) throw new CalcError('Empty expression')
  let p = 0
  const W = (v) => wrap(v, bits, signed)
  const apply = (o, a, b) => {
    switch (o) {
      case '+': return a + b
      case '-': return a - b
      case '*': return a * b
      case '/': if (b === 0n) throw new CalcError('Cannot divide by zero'); return a / b
      case '%': if (b === 0n) throw new CalcError('Modulo by zero'); return a % b
      case '&': return a & b
      case '|': return a | b
      case '^': return a ^ b
      case 'NAND': return ~(a & b)
      case 'NOR': return ~(a | b)
      case '<<': return a << b
      case '>>': {
        // arithmetic shift for signed, logical for unsigned
        return signed ? a >> b : wrap(a, bits, false) >> b
      }
    }
  }
  function level(i) {
    if (i === LEVELS.length) return unary()
    let v = level(i + 1)
    while (toks[p] && toks[p].t === 'op' && LEVELS[i].includes(toks[p].v)) {
      const o = toks[p++].v
      v = W(apply(o, v, level(i + 1)))
    }
    return v
  }
  function unary() {
    const tk = toks[p]
    if (!tk) throw new CalcError('Unexpected end of expression')
    if (tk.t === 'op' && tk.v === '-') { p++; return W(-unary()) }
    if (tk.t === 'op' && tk.v === '~') { p++; return W(~unary()) }
    if (tk.t === 'op' && tk.v === '(') {
      p++
      const v = level(0)
      if (!toks[p] || toks[p].v !== ')') throw new CalcError('Missing )')
      p++
      return v
    }
    if (tk.t === 'num') { p++; return W(tk.v) }
    throw new CalcError('Unexpected "' + tk.v + '"')
  }
  const v = level(0)
  if (p < toks.length) throw new CalcError('Unexpected "' + toks[p].v + '"')
  return v
}
