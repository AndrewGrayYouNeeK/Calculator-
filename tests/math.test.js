import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as M from '../src/lib/math.js'
import { progEval, toBase, wrap } from '../src/lib/programmer.js'

const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(b)), a + ' ≈ ' + b)

test('gcd, lcm, primes', () => {
  assert.equal(M.gcd(48, 18), 6)
  assert.equal(M.lcm(4, 6), 12)
  assert.equal(M.lcmList([2, 3, 4, 5]), 60)
  assert.ok(M.isPrime(97)); assert.ok(!M.isPrime(91)); assert.ok(M.isPrime(2147483647))
  assert.deepEqual(M.factorize(360), [[2, 3], [3, 2], [5, 1]])
  assert.deepEqual(M.divisors(12), [1, 2, 3, 4, 6, 12])
})

test('statistics', () => {
  const s = M.stats([2, 4, 4, 4, 5, 5, 7, 9])
  assert.equal(s.mean, 5); assert.equal(s.median, 4.5); assert.deepEqual(s.modes, [4])
  assert.equal(s.popSd, 2); close(s.sampleSd, 2.138089935)
  assert.equal(s.range, 7)
})

test('equation solvers', () => {
  assert.deepEqual(M.solveQuadratic(1, -3, 2).real, [1, 2])
  const c = M.solveQuadratic(1, 2, 5).complex
  assert.equal(c[0].re, -1); assert.equal(Math.abs(c[0].im), 2)
  const cub = M.solveCubic(1, -6, 11, -6).real
  ;[1, 2, 3].forEach((x, i) => close(cub[i], x))
  const [x, y, z] = M.solveSystem([[1, 1, 1], [0, 2, 5], [2, 5, -1]], [6, -4, 27])
  close(x, 5); close(y, 3); close(z, -2)
  assert.throws(() => M.solveSystem([[1, 2], [2, 4]], [3, 6]), /singular/)
})

test('matrices', () => {
  assert.deepEqual(M.matMul([[1, 2], [3, 4]], [[5, 6], [7, 8]]), [[19, 22], [43, 50]])
  assert.equal(M.det([[1, 2], [3, 4]]), -2)
  const inv = M.inverse([[4, 7], [2, 6]])
  close(inv[0][0], 0.6); close(inv[0][1], -0.7); close(inv[1][0], -0.2); close(inv[1][1], 0.4)
  assert.deepEqual(M.transpose([[1, 2, 3]]), [[1], [2], [3]])
})

test('fractions, bases, roman numerals, words', () => {
  assert.deepEqual(M.fracOp([1, 2], [1, 3], '+'), [5, 6])
  assert.deepEqual(M.fracOp([3, 4], [2, 3], '/'), [9, 8])
  assert.equal(M.mixed([9, 4]), '2 1/4')
  assert.deepEqual(M.toFraction(0.875), [7, 8])
  assert.deepEqual(M.toFraction(0.3333333333333333), [1, 3])
  assert.equal(M.convertBase('255', 10, 16), 'FF')
  assert.equal(M.convertBase('ff', 16, 2), '11111111')
  assert.equal(M.convertBase('18446744073709551615', 10, 16), 'FFFFFFFFFFFFFFFF')
  assert.throws(() => M.convertBase('2', 2, 10), /valid/)
  assert.equal(M.toRoman(1994), 'MCMXCIV'); assert.equal(M.fromRoman('MMXXVI'), 2026)
  assert.throws(() => M.fromRoman('IIII'))
  assert.equal(M.numberToWords(1234), 'one thousand two hundred thirty-four')
})

test('programmer mode', () => {
  assert.equal(progEval('FF AND 0F', { base: 16 }), 15n)
  assert.equal(progEval('1 << 10'), 1024n)
  assert.equal(progEval('5 XOR 3'), 6n)
  assert.equal(progEval('~0', { bits: 8, signed: false }), 255n)
  assert.equal(progEval('~0', { bits: 8, signed: true }), -1n)
  assert.equal(progEval('127 + 1', { bits: 8, signed: true }), -128n)
  assert.equal(toBase(-1n, 16, 16), 'FFFF')
  assert.equal(progEval('1010 OR 0101', { base: 2 }), 15n)
  assert.equal(progEval('17 / 5'), 3n)
  assert.equal(progEval('17 % 5'), 2n)
  assert.equal(wrap(256n, 8, false), 0n)
  assert.throws(() => progEval('2', { base: 2 }), /not valid/)
})
