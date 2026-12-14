import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evaluate } from '../src/lib/parser.js'
import { fmt, clean } from '../src/lib/format.js'

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), a + ' ≈ ' + b)
const E = (s, ctx) => evaluate(s, ctx)

test('precedence and associativity', () => {
  assert.equal(E('2+3*4'), 14)
  assert.equal(E('(2+3)*4'), 20)
  assert.equal(E('2^3^2'), 512)
  assert.equal(E('-2^2'), -4)
  assert.equal(E('2^-1'), 0.5)
  assert.equal(E('10-4-3'), 3)
  assert.equal(E('100/10/5'), 2)
  assert.equal(E('2*-3'), -6)
})

test('implicit multiplication and constants', () => {
  close(E('2pi'), 2 * Math.PI)
  assert.equal(E('3(4+1)'), 15)
  assert.equal(E('(1+1)(2+2)'), 8)
  close(E('e'), Math.E)
  close(E('π'), Math.PI)
  close(E('phi'), (1 + Math.sqrt(5)) / 2)
})

test('unicode operators', () => {
  assert.equal(E('6×7'), 42)
  assert.equal(E('8÷2'), 4)
  assert.equal(E('√16+3'), 7)
  assert.equal(E('2**10'), 1024)
})

test('trig in degrees, radians and gradians', () => {
  assert.equal(E('sin(30)', { angle: 'deg' }).toFixed(12), '0.500000000000')
  assert.equal(E('cos(90)', { angle: 'deg' }), 0)
  assert.equal(E('sin(180)', { angle: 'deg' }), 0)
  assert.equal(E('tan(45)', { angle: 'deg' }).toFixed(12), '1.000000000000')
  assert.equal(E('asin(1)', { angle: 'deg' }), 90)
  close(E('acos(0)', { angle: 'rad' }), Math.PI / 2)
  assert.equal(E('sin(pi)', { angle: 'rad' }), 0)
  assert.equal(E('sin(100)', { angle: 'grad' }), 1)
  assert.throws(() => E('tan(90)', { angle: 'deg' }), /undefined/)
  assert.throws(() => E('asin(2)'), /between -1 and 1/)
})

test('hyperbolic, logs, roots, powers', () => {
  close(E('sinh(1)'), Math.sinh(1))
  close(E('cosh(0)'), 1)
  close(E('ln(e^2)'), 2)
  assert.equal(E('log(1000)'), 3)
  assert.equal(E('log(8, 2)'), 3)
  assert.equal(E('log2(1024)'), 10)
  assert.equal(E('sqrt(144)'), 12)
  assert.equal(E('cbrt(-27)'), -3)
  assert.equal(E('root(-32, 5)'), -2)
  close(E('exp(1)'), Math.E)
  assert.throws(() => E('sqrt(-1)'), /negative/)
  assert.throws(() => E('ln(0)'), /positive/)
})

test('factorial, combinatorics, gcd/lcm, mod, percent', () => {
  assert.equal(E('5!'), 120)
  assert.equal(E('0!'), 1)
  assert.equal(E('3!!'), 720)
  close(E('0.5!'), Math.sqrt(Math.PI) / 2, 1e-12)
  assert.equal(E('nPr(5, 2)'), 20)
  assert.equal(E('nCr(52, 5)'), 2598960)
  assert.equal(E('gcd(12, 18, 30)'), 6)
  assert.equal(E('lcm(4, 6)'), 12)
  assert.equal(E('10 mod 3'), 1)
  assert.equal(E('-7 mod 3'), 2)
  assert.equal(E('mod(17, 5)'), 2)
  assert.equal(E('50%'), 0.5)
  assert.equal(E('200*15%'), 30)
  assert.equal(E('abs(-3)'), 3)
  assert.equal(E('max(1, 9, 4)'), 9)
})

test('variables (Ans, memory)', () => {
  assert.equal(E('ans*2', { vars: { ans: 21 } }), 42)
  assert.equal(E('M+1', { vars: { M: 4 } }), 5)
})

test('errors are reported, not thrown as crashes, and eval is never used', () => {
  assert.throws(() => E(''), /Empty/)
  assert.throws(() => E('2+'), /end/)
  assert.throws(() => E('1/0'), /divide by zero/)
  assert.throws(() => E('foo(2)'), /Unknown/)
  assert.throws(() => E('sin 30'), /parentheses/)
  assert.throws(() => E('alert(1)'), /Unknown/)
  assert.throws(() => E('constructor'), /Unknown/)
  assert.throws(() => E('2 $ 3'), /Unexpected/)
  assert.throws(() => E('(1+2))'), /Unexpected/)
})

test('float noise is hidden by formatting', () => {
  assert.equal(fmt(E('0.1+0.2')), '0.3')
  assert.equal(fmt(1234567.891), '1,234,567.891')
  assert.equal(fmt(1e21), '1e21')
  assert.equal(fmt(-0.000000012345), '-1.2345e-8')
  assert.equal(clean(0.1 * 3), 0.3)
  assert.equal(fmt(NaN), 'Undefined')
})
