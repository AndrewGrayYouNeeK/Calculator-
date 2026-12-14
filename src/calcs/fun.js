import { F, req, check, given, row, rand, randInt } from './helpers.js'
import { fmt } from '../lib/format.js'
import { toRoman, fromRoman, numberToWords, nCr } from '../lib/math.js'

const G = 'Fun & Misc'
export const GRADE_POINTS = { 'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, 'D-': 0.7, F: 0 }
export function letter(p) {
  return p >= 93 ? 'A' : p >= 90 ? 'A-' : p >= 87 ? 'B+' : p >= 83 ? 'B' : p >= 80 ? 'B-' : p >= 77 ? 'C+' : p >= 73 ? 'C' : p >= 70 ? 'C-' : p >= 67 ? 'D+' : p >= 63 ? 'D' : p >= 60 ? 'D-' : 'F'
}
export function parseDice(s) {
  const m = /^\s*(\d*)\s*d\s*(\d+)\s*(([+-])\s*(\d+))?\s*$/i.exec(s)
  if (!m) throw new Error('Use dice notation like 2d6+3')
  const n = m[1] ? +m[1] : 1, sides = +m[2], mod = m[3] ? (m[4] === '-' ? -1 : 1) * +m[5] : 0
  check(n >= 1 && n <= 1000 && sides >= 2 && sides <= 1000, 'Use 1–1000 dice with 2–1000 sides')
  return { n, sides, mod }
}

export default [
  {
    id: 'random', title: 'Random number generator', group: G, random: true, keywords: 'random number generator pick rng lottery',
    desc: 'Uses your browser’s cryptographic random source.',
    fields: [F.num('min', 'Minimum', 1), F.num('max', 'Maximum', 100), F.num('count', 'How many', 1), F.sel('unique', 'No repeats', [['no', 'Allow repeats'], ['yes', 'Unique numbers']]), F.sel('kind', 'Type', [['int', 'Whole numbers'], ['dec', 'Decimals']])],
    run(v) {
      req(v.min, v.max); check(v.max >= v.min, 'Max must be ≥ min')
      const count = given(v.count) ? Math.min(1000, Math.max(1, Math.floor(v.count))) : 1
      const out = []
      if (v.kind === 'dec') for (let i = 0; i < count; i++) out.push(fmt(v.min + rand() * (v.max - v.min), { digits: 8 }))
      else {
        const lo = Math.ceil(v.min), hi = Math.floor(v.max)
        check(hi >= lo, 'No whole numbers in that range')
        if (v.unique === 'yes') {
          check(hi - lo + 1 >= count, 'Not enough distinct numbers in that range')
          const seen = new Set()
          while (seen.size < count) seen.add(randInt(lo, hi))
          out.push(...[...seen].map(String))
        } else for (let i = 0; i < count; i++) out.push(String(randInt(lo, hi)))
      }
      return [row(count === 1 ? 'Result' : 'Results', out.join(', '), { primary: true })]
    },
  },
  {
    id: 'dice', title: 'Dice roller', group: G, random: true, keywords: 'dice roll d20 d6 tabletop dnd rpg',
    desc: 'Standard dice notation, e.g. 1d20, 3d6+2, 2d10-1.',
    fields: [F.text('dice', 'Dice', '2d6+3')],
    run(v) {
      const { n, sides, mod } = parseDice(v.dice)
      const rolls = Array.from({ length: n }, () => randInt(1, sides))
      const total = rolls.reduce((a, b) => a + b, 0) + mod
      return [row('Total', total, { primary: true }), row('Rolls', rolls.join(', ') + (mod ? ' ' + (mod > 0 ? '+' : '−') + ' ' + Math.abs(mod) : '')), row('Possible range', n + mod + ' – ' + (n * sides + mod)), row('Average roll', (n * (sides + 1)) / 2 + mod)]
    },
  },
  {
    id: 'coin', title: 'Coin flipper', group: G, random: true, keywords: 'coin flip toss heads tails',
    desc: 'Flip one coin or many.',
    fields: [F.num('n', 'Number of flips', 1)],
    run(v) {
      const n = given(v.n) ? Math.min(10000, Math.max(1, Math.floor(v.n))) : 1
      const flips = Array.from({ length: n }, () => (rand() < 0.5 ? 'H' : 'T'))
      const h = flips.filter((x) => x === 'H').length
      if (n === 1) return [row('Result', flips[0] === 'H' ? 'Heads' : 'Tails', { primary: true })]
      return [row('Heads / Tails', h + ' / ' + (n - h), { primary: true }), row('Heads %', fmt((h / n) * 100) + '%'), ...(n <= 200 ? [row('Sequence', flips.join(''))] : [])]
    },
  },
  {
    id: 'gpa', title: 'GPA calculator', group: G, keywords: 'gpa grade point average college credits semester',
    desc: 'One course per line: letter grade (or grade points) and credits.',
    fields: [F.area('list', 'Grade, credits', 'A, 3\nB+, 4\nA-, 3\nC, 2')],
    run(v) {
      let pts = 0, cr = 0
      for (const line of String(v.list).split('\n').map((s) => s.trim()).filter(Boolean)) {
        const [g, c] = line.split(/[,\s]+/)
        const gp = GRADE_POINTS[g.toUpperCase()] ?? Number(g)
        const credits = Number(c)
        check(Number.isFinite(gp) && Number.isFinite(credits), 'Could not read "' + line + '"')
        pts += gp * credits; cr += credits
      }
      check(cr > 0, 'Total credits must be positive')
      return [row('GPA', (pts / cr).toFixed(2), { primary: true }), row('Total credits', cr), row('Quality points', pts)]
    },
  },
  {
    id: 'grade', title: 'Weighted grade', group: G, keywords: 'grade weighted average class grade percent letter grade',
    desc: 'One item per line: score (or score/max) and weight %.',
    fields: [F.area('list', 'Score, weight', '92, 20\n85/100, 30\n78, 50')],
    run(v) {
      let sum = 0, w = 0
      for (const line of String(v.list).split('\n').map((s) => s.trim()).filter(Boolean)) {
        const [sc, wt] = line.split(/[,\s]+/)
        const [a, b] = sc.split('/').map(Number)
        const pctScore = b ? (a / b) * 100 : a
        const weight = Number(wt)
        check(Number.isFinite(pctScore) && Number.isFinite(weight), 'Could not read "' + line + '"')
        sum += pctScore * weight; w += weight
      }
      check(w > 0, 'Weights must add up to more than 0')
      const g = sum / w
      return [row('Grade', fmt(g, { maxDecimals: 2 }) + '%', { primary: true }), row('Letter', letter(g)), row('Weights total', w + '%')]
    },
  },
  {
    id: 'final-grade', title: 'Final exam grade needed', group: G, keywords: 'final exam grade needed what do i need on the final',
    desc: 'What you need on the final to reach a target grade.',
    fields: [F.num('cur', 'Current grade (%)', 84), F.num('want', 'Desired grade (%)', 88), F.num('w', 'Final exam weight (%)', 25)],
    run(v) {
      req(v.cur, v.want, v.w); check(v.w > 0 && v.w <= 100, 'Weight must be 1–100%')
      const w = v.w / 100, need = (v.want - v.cur * (1 - w)) / w
      return [row('You need on the final', fmt(need, { maxDecimals: 2 }) + '%', { primary: true }), row('Note', need > 100 ? 'Above 100% — not reachable without extra credit' : need <= 0 ? 'Already locked in!' : 'Good luck!')]
    },
  },
  {
    id: 'roman', title: 'Roman numerals', group: G, keywords: 'roman numerals convert numbers mcmxc',
    desc: 'Type a number or a Roman numeral (1–3999).',
    fields: [F.text('x', 'Number or numeral', '2026')],
    run(v) {
      const s = String(v.x).trim()
      if (/^\d+$/.test(s)) return [row('Roman numeral', toRoman(Number(s)), { primary: true })]
      return [row('Number', fromRoman(s), { primary: true })]
    },
  },
  {
    id: 'words', title: 'Number to words', group: G, keywords: 'number to words spell out cheque check writing english',
    desc: 'Spell out a whole number in English (with cents for check writing).',
    fields: [F.num('x', 'Number', 1234567.89)],
    run(v) {
      req(v.x)
      const whole = Math.trunc(v.x), cents = Math.round(Math.abs(v.x - whole) * 100)
      const w = numberToWords(whole)
      return [row('In words', w, { primary: true }), row('Check style', w[0].toUpperCase() + w.slice(1) + ' and ' + String(cents).padStart(2, '0') + '/100 dollars')]
    },
  },
  {
    id: 'password', title: 'Password generator', group: G, random: true, keywords: 'password generator random secure strong entropy',
    desc: 'Generated locally in your browser; nothing is sent anywhere.',
    fields: [F.num('len', 'Length', 20), F.sel('sets', 'Characters', [['all', 'Letters, digits, symbols'], ['alnum', 'Letters and digits'], ['digits', 'Digits only (PIN)']])],
    run(v) {
      req(v.len); check(v.len >= 4 && v.len <= 256, 'Length 4–256')
      const L = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', D = '23456789', S = '!@#$%^&*-_=+?'
      const pool = v.sets === 'digits' ? '0123456789' : v.sets === 'alnum' ? L + D : L + D + S
      let pw = ''
      for (let i = 0; i < v.len; i++) pw += pool[Math.floor(rand() * pool.length)]
      return [row('Password', pw, { primary: true, mono: true }), row('Strength', fmt(Math.floor(v.len * Math.log2(pool.length))) + ' bits of entropy')]
    },
  },
  {
    id: 'lottery', title: 'Lottery odds', group: G, keywords: 'lottery odds powerball mega millions jackpot chance probability',
    desc: 'Odds of matching all numbers (e.g. Powerball: 5 of 69 + 1 of 26).',
    fields: [F.num('k', 'Numbers picked', 5), F.num('n', 'From a pool of', 69), F.num('bn', 'Bonus ball pool (0 if none)', 26)],
    run(v) {
      req(v.k, v.n)
      const odds = nCr(v.n, v.k) * (given(v.bn) && v.bn > 0 ? v.bn : 1)
      return [row('Jackpot odds', '1 in ' + fmt(odds), { primary: true }), row('Probability', fmt((1 / odds) * 100) + '%')]
    },
  },
  {
    id: 'birthday', title: 'Birthday paradox', group: G, keywords: 'birthday paradox probability shared birthday same birthday people room',
    desc: 'Chance that at least two people share a birthday.',
    fields: [F.num('n', 'People in the room', 23)],
    run(v) {
      req(v.n); check(v.n >= 1 && Number.isInteger(v.n), 'Enter a whole number of people')
      let p = 1
      for (let i = 0; i < Math.min(v.n, 366); i++) p *= (365 - i) / 365
      return [row('Chance of a shared birthday', fmt((1 - p) * 100, { maxDecimals: 4 }) + '%', { primary: true })]
    },
  },
]
