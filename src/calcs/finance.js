import { F, req, check, given, row } from './helpers.js'
import { fmt, money, pct, parseList } from '../lib/format.js'

const G = 'Finance'

/** Monthly amortization. rate = annual %, n = months. */
export function amortize(P, rate, n, extra = 0) {
  const i = rate / 100 / 12
  const pay = i === 0 ? P / n : (P * i) / (1 - (1 + i) ** -n)
  const sched = []
  let bal = P, totI = 0, m = 0
  while (bal > 1e-8 && m < 1200) {
    m++
    const int = bal * i
    let prin = pay + extra - int
    if (prin > bal) prin = bal
    bal -= prin
    totI += int
    sched.push({ month: m, interest: int, principal: prin, payment: int + prin, balance: Math.max(bal, 0) })
  }
  return { payment: pay, schedule: sched, totalInterest: totI, months: m }
}
function yearly(sched) {
  const out = []
  for (const s of sched) {
    const y = Math.ceil(s.month / 12)
    if (!out[y - 1]) out[y - 1] = { year: y, interest: 0, principal: 0, balance: 0 }
    out[y - 1].interest += s.interest; out[y - 1].principal += s.principal; out[y - 1].balance = s.balance
  }
  return out
}
const yrs = (m) => Math.floor(m / 12) + ' yr ' + (m % 12) + ' mo'

export default [
  {
    id: 'loan', title: 'Loan payment & amortization', group: G, keywords: 'loan payment amortization schedule interest personal loan monthly payment extra payment',
    desc: 'Monthly payment, total interest and a full month-by-month schedule.',
    fields: [F.num('P', 'Loan amount ($)', 20000), F.num('rate', 'Interest rate (APR %)', 6.5), F.num('years', 'Term (years)', 5), F.num('extra', 'Extra monthly payment ($)', 0)],
    run(v) {
      req(v.P, v.rate, v.years); check(v.P > 0 && v.years > 0, 'Amount and term must be positive')
      check(v.years <= 100, 'Term can be at most 100 years')
      const a = amortize(v.P, v.rate, Math.round(v.years * 12), given(v.extra) ? v.extra : 0)
      return {
        rows: [row('Monthly payment', money(a.payment), { primary: true }), row('Total interest', money(a.totalInterest)), row('Total paid', money(v.P + a.totalInterest)), row('Paid off in', yrs(a.months))],
        table: { title: 'Amortization schedule', columns: ['Month', 'Payment', 'Principal', 'Interest', 'Balance'], rows: a.schedule.map((s) => [s.month, money(s.payment), money(s.principal), money(s.interest), money(s.balance)]) },
      }
    },
  },
  {
    id: 'mortgage', title: 'Mortgage calculator', group: G, keywords: 'mortgage home loan house payment piti property tax insurance pmi down payment amortization',
    desc: 'Principal & interest plus taxes, insurance, PMI and HOA, with a yearly schedule.',
    fields: [
      F.num('price', 'Home price ($)', 350000), F.num('down', 'Down payment (%)', 20), F.num('rate', 'Interest rate (%)', 6.75), F.num('years', 'Term (years)', 30),
      F.num('tax', 'Property tax per year ($)', 4200), F.num('ins', 'Home insurance per year ($)', 1500), F.num('pmi', 'PMI (% of loan per year, if < 20% down)', 0.5), F.num('hoa', 'HOA per month ($)', 0), F.num('extra', 'Extra monthly principal ($)', 0),
    ],
    run(v) {
      req(v.price, v.down, v.rate, v.years)
      const loan = v.price * (1 - v.down / 100)
      check(loan > 0, 'Loan amount must be positive')
      check(v.years > 0 && v.years <= 100, 'Term must be between 0 and 100 years')
      const a = amortize(loan, v.rate, Math.round(v.years * 12), given(v.extra) ? v.extra : 0)
      const z = (x) => (given(x) ? x : 0)
      const pmi = v.down < 20 ? (loan * z(v.pmi)) / 100 / 12 : 0
      const total = a.payment + z(v.tax) / 12 + z(v.ins) / 12 + pmi + z(v.hoa)
      return {
        rows: [row('Total monthly payment', money(total), { primary: true }), row('Principal & interest', money(a.payment)), row('Property tax', money(z(v.tax) / 12)), row('Insurance', money(z(v.ins) / 12)),
          row('PMI', money(pmi)), row('HOA', money(z(v.hoa))), row('Loan amount', money(loan)), row('Down payment', money(v.price - loan)), row('Total interest', money(a.totalInterest)), row('Paid off in', yrs(a.months))],
        table: { title: 'Yearly schedule', columns: ['Year', 'Principal', 'Interest', 'Balance'], rows: yearly(a.schedule).map((y) => [y.year, money(y.principal), money(y.interest), money(y.balance)]) },
      }
    },
  },
  {
    id: 'auto-loan', title: 'Auto loan', group: G, keywords: 'car loan auto financing vehicle payment trade-in',
    desc: 'Monthly car payment including tax, down payment and trade-in.',
    fields: [F.num('price', 'Vehicle price ($)', 32000), F.num('down', 'Down payment ($)', 4000), F.num('trade', 'Trade-in value ($)', 3000), F.num('tax', 'Sales tax %', 6), F.num('fees', 'Fees ($)', 500), F.num('rate', 'APR %', 7.2), F.num('months', 'Term (months)', 60)],
    run(v) {
      req(v.price, v.rate, v.months)
      check(v.months > 0 && v.months <= 1200, 'Term must be 1–1200 months')
      const z = (x) => (given(x) ? x : 0)
      const financed = v.price * (1 + z(v.tax) / 100) + z(v.fees) - z(v.down) - z(v.trade)
      check(financed > 0, 'Nothing to finance')
      const a = amortize(financed, v.rate, v.months)
      return [row('Monthly payment', money(a.payment), { primary: true }), row('Amount financed', money(financed)), row('Total interest', money(a.totalInterest)), row('Total cost of car', money(financed + a.totalInterest + z(v.down) + z(v.trade)))]
    },
  },
  {
    id: 'compound', title: 'Compound interest', group: G, keywords: 'compound interest investment growth savings future value monthly contribution',
    desc: 'Growth of a deposit plus regular monthly contributions.',
    fields: [F.num('P', 'Initial deposit ($)', 10000), F.num('rate', 'Annual interest rate (%)', 7), F.num('years', 'Years', 20),
      F.sel('n', 'Compounding', [['12', 'Monthly'], ['365', 'Daily'], ['4', 'Quarterly'], ['2', 'Semi-annually'], ['1', 'Annually'], ['cont', 'Continuously']]), F.num('pmt', 'Monthly contribution ($)', 200)],
    run(v) {
      req(v.P, v.rate, v.years)
      check(v.years > 0 && v.years <= 200, 'Years must be between 0 and 200')
      const r = v.rate / 100, c = given(v.pmt) ? v.pmt : 0
      const growth = (t) => (v.n === 'cont' ? Math.exp(r * t) : (1 + r / +v.n) ** (+v.n * t))
      const im = v.n === 'cont' ? Math.exp(r / 12) - 1 : (1 + r / +v.n) ** (+v.n / 12) - 1
      const fv = (t) => v.P * growth(t) + (im === 0 ? c * 12 * t : (c * ((1 + im) ** (12 * t) - 1)) / im)
      const total = fv(v.years), contrib = v.P + c * 12 * v.years
      const rows = []
      for (let y = 1; y <= Math.ceil(v.years); y++) { const t = Math.min(y, v.years); rows.push([y, money(v.P + c * 12 * t), money(fv(t) - v.P - c * 12 * t), money(fv(t))]) }
      return {
        rows: [row('Future value', money(total), { primary: true }), row('Total contributions', money(contrib)), row('Interest earned', money(total - contrib)), row('Effective annual rate (APY)', pct((growth(1) - 1) * 100, 4))],
        table: { title: 'Growth by year', columns: ['Year', 'Contributed', 'Interest', 'Balance'], rows },
      }
    },
  },
  {
    id: 'simple-interest', title: 'Simple interest', group: G, keywords: 'simple interest principal rate time I = Prt',
    desc: 'I = P × r × t',
    fields: [F.num('P', 'Principal ($)', 5000), F.num('rate', 'Annual rate (%)', 4), F.num('t', 'Time (years)', 3)],
    run(v) { req(v.P, v.rate, v.t); const i = (v.P * v.rate * v.t) / 100; return [row('Interest', money(i), { primary: true }), row('Total', money(v.P + i))] },
  },
  {
    id: 'savings-goal', title: 'Savings goal', group: G, keywords: 'savings goal how much to save per month target emergency fund',
    desc: 'How much to save each month to reach a goal.',
    fields: [F.num('goal', 'Goal ($)', 25000), F.num('now', 'Current savings ($)', 2000), F.num('rate', 'Annual return (%)', 4.5), F.num('years', 'Years', 3)],
    run(v) {
      req(v.goal, v.years); const S = given(v.now) ? v.now : 0, r = given(v.rate) ? v.rate : 0
      const i = r / 100 / 12, n = Math.round(v.years * 12)
      check(n > 0, 'Years must be positive')
      const grown = S * (1 + i) ** n
      if (grown >= v.goal) return [row('Monthly saving needed', money(0), { primary: true }), row('Note', 'Your current savings reach the goal on their own')]
      const need = i === 0 ? (v.goal - S) / n : ((v.goal - grown) * i) / ((1 + i) ** n - 1)
      return [row('Monthly saving needed', money(need), { primary: true }), row('Total you deposit', money(need * n + S)), row('Interest earned', money(v.goal - need * n - S))]
    },
  },
  {
    id: 'roi', title: 'ROI & CAGR', group: G, keywords: 'return on investment roi cagr annualized return profit gain',
    desc: 'Return on investment and compound annual growth rate.',
    fields: [F.num('a', 'Amount invested ($)', 10000), F.num('b', 'Final value ($)', 16500), F.num('years', 'Years held', 4)],
    run(v) {
      req(v.a, v.b); check(v.a > 0, 'Investment must be positive')
      const out = [row('ROI', pct(((v.b - v.a) / v.a) * 100), { primary: true }), row('Gain / loss', money(v.b - v.a))]
      if (given(v.years) && v.years > 0 && v.b > 0) out.push(row('Annualized (CAGR)', pct(((v.b / v.a) ** (1 / v.years) - 1) * 100)))
      return out
    },
  },
  {
    id: 'inflation', title: 'Inflation', group: G, keywords: 'inflation purchasing power future cost cpi value of money',
    desc: 'Future cost of today’s money, and purchasing power.',
    fields: [F.num('amt', 'Amount today ($)', 100), F.num('rate', 'Inflation rate (%/yr)', 3), F.num('years', 'Years', 10)],
    run(v) {
      req(v.amt, v.rate, v.years)
      const f = (1 + v.rate / 100) ** v.years
      return [row('Future cost of the same goods', money(v.amt * f), { primary: true }), row('Purchasing power of ' + money(v.amt) + ' then', money(v.amt / f)), row('Cumulative inflation', pct((f - 1) * 100))]
    },
  },
  {
    id: 'break-even', title: 'Break-even point', group: G, keywords: 'break even units fixed costs variable costs contribution margin business',
    desc: 'Units you need to sell to cover costs.',
    fields: [F.num('fixed', 'Fixed costs ($)', 50000), F.num('price', 'Price per unit ($)', 40), F.num('vc', 'Variable cost per unit ($)', 15)],
    run(v) {
      req(v.fixed, v.price, v.vc); check(v.price > v.vc, 'Price must be higher than variable cost')
      const cm = v.price - v.vc, u = v.fixed / cm
      return [row('Break-even units', Math.ceil(u - 1e-9), { primary: true }), row('Exact units', u), row('Break-even revenue', money(u * v.price)), row('Contribution margin / unit', money(cm)), row('Contribution margin ratio', pct((cm / v.price) * 100))]
    },
  },
  {
    id: 'margin', title: 'Profit margin & markup', group: G, keywords: 'profit margin markup gross margin selling price cost pricing',
    desc: 'Margin and markup from cost and price — or price from a target.',
    fields: [F.sel('mode', 'I know', [['cp', 'Cost and price'], ['cm', 'Cost and target margin %'], ['ck', 'Cost and markup %']]), F.num('cost', 'Cost ($)', 60), F.num('x', 'Price ($) / margin % / markup %', 100)],
    run(v) {
      req(v.cost, v.x)
      let price
      if (v.mode === 'cp') price = v.x
      else if (v.mode === 'cm') { check(v.x < 100, 'Margin must be below 100%'); price = v.cost / (1 - v.x / 100) } else price = v.cost * (1 + v.x / 100)
      const profit = price - v.cost
      return [row('Selling price', money(price), { primary: v.mode !== 'cp' }), row('Profit', money(profit), { primary: v.mode === 'cp' }), row('Gross margin', price ? pct((profit / price) * 100) : '—'), row('Markup', v.cost ? pct((profit / v.cost) * 100) : '—')]
    },
  },
  {
    id: 'currency-format', title: 'Currency formatter', group: G, keywords: 'currency format money locale symbol dollars euros yen pounds',
    desc: 'How an amount is written in different currencies and locales (no live exchange rates).',
    fields: [F.num('x', 'Amount', 1234567.891), F.sel('cur', 'Currency', ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'MXN', 'INR', 'CNY', 'CHF', 'BRL', 'KRW', 'SEK', 'ZAR'])],
    run(v) {
      req(v.x)
      const locs = [['en-US', 'US'], ['en-GB', 'UK'], ['de-DE', 'Germany'], ['fr-FR', 'France'], ['ja-JP', 'Japan'], ['en-IN', 'India'], ['pt-BR', 'Brazil']]
      return [row('Formatted', money(v.x, v.cur), { primary: true }), ...locs.map(([l, n]) => row(n + ' style', money(v.x, v.cur, l))),
        row('Accounting (negative)', new Intl.NumberFormat('en-US', { style: 'currency', currency: v.cur, currencySign: 'accounting' }).format(-Math.abs(v.x))),
        row('Compact', new Intl.NumberFormat('en-US', { style: 'currency', currency: v.cur, notation: 'compact' }).format(v.x))]
    },
  },
  {
    id: 'credit-card', title: 'Credit card payoff', group: G, keywords: 'credit card debt payoff months interest minimum payment',
    desc: 'How long a fixed monthly payment takes to clear a balance.',
    fields: [F.num('bal', 'Balance ($)', 6000), F.num('apr', 'APR (%)', 22.9), F.num('pay', 'Monthly payment ($)', 250)],
    run(v) {
      req(v.bal, v.apr, v.pay)
      const i = v.apr / 100 / 12
      check(v.pay > v.bal * i, 'Payment must be more than the monthly interest (' + money(v.bal * i) + ') or the debt never shrinks')
      let bal = v.bal, m = 0, int = 0
      while (bal > 1e-9 && m < 1200) { const x = bal * i; int += x; bal = bal + x - Math.min(v.pay, bal + x); m++ }
      return [row('Time to pay off', yrs(m) + ' (' + m + ' payments)', { primary: true }), row('Total interest', money(int)), row('Total paid', money(v.bal + int))]
    },
  },
  {
    id: 'tvm', title: 'Present & future value', group: G, keywords: 'present value future value time value of money discount annuity pv fv',
    desc: 'Time value of money with optional periodic payments (end of period).',
    fields: [F.sel('mode', 'Solve for', [['fv', 'Future value'], ['pv', 'Present value']]), F.num('x', 'Known value: PV or FV ($)', 1000), F.num('rate', 'Rate per period (%)', 5), F.num('n', 'Number of periods', 10), F.num('pmt', 'Payment per period ($)', 0)],
    run(v) {
      req(v.x, v.rate, v.n)
      const r = v.rate / 100, g = (1 + r) ** v.n, p = given(v.pmt) ? v.pmt : 0
      const ann = r === 0 ? v.n : (g - 1) / r
      if (v.mode === 'fv') return [row('Future value', money(v.x * g + p * ann), { primary: true })]
      return [row('Present value', money((v.x - p * ann) / g), { primary: true })]
    },
  },
  {
    id: 'npv-irr', title: 'NPV & IRR', group: G, keywords: 'net present value internal rate of return cash flows payback investment appraisal',
    desc: 'First cash flow is today (usually negative), then one per period.',
    fields: [F.num('rate', 'Discount rate (%)', 8), F.area('cf', 'Cash flows', '-10000, 3000, 4200, 6800')],
    run(v) {
      req(v.rate)
      const cf = parseList(v.cf)
      check(cf.length >= 2, 'Enter at least two cash flows')
      const npv = (r) => cf.reduce((s, c, t) => s + c / (1 + r) ** t, 0)
      let irr = NaN, lo = -0.9999, hi = 10
      if (npv(lo) * npv(hi) < 0) { for (let k = 0; k < 200; k++) { const mid = (lo + hi) / 2; if (npv(lo) * npv(mid) <= 0) hi = mid; else lo = mid } irr = (lo + hi) / 2 }
      let cum = 0, payback = null
      for (let t = 0; t < cf.length; t++) { const prev = cum; cum += cf[t]; if (payback === null && t > 0 && prev < 0 && cum >= 0) payback = t - 1 + -prev / cf[t] }
      return [row('NPV', money(npv(v.rate / 100)), { primary: true }), row('IRR', Number.isNaN(irr) ? 'No IRR found' : pct(irr * 100, 3)), row('Payback period', payback === null ? 'Not paid back' : fmt(payback, { digits: 4 }) + ' periods')]
    },
  },
  {
    id: 'depreciation', title: 'Depreciation', group: G, keywords: 'depreciation straight line declining balance asset book value salvage',
    desc: 'Straight-line or double-declining-balance schedule.',
    fields: [F.num('cost', 'Asset cost ($)', 30000), F.num('salvage', 'Salvage value ($)', 5000), F.num('life', 'Useful life (years)', 5), F.sel('m', 'Method', [['sl', 'Straight line'], ['ddb', 'Double declining balance']])],
    run(v) {
      req(v.cost, v.salvage, v.life); check(v.life >= 1 && Number.isInteger(v.life) && v.life <= 100, 'Life must be a whole number of years')
      const rows = []
      let book = v.cost
      for (let y = 1; y <= v.life; y++) {
        let d = v.m === 'sl' ? (v.cost - v.salvage) / v.life : book * (2 / v.life)
        if (v.m === 'ddb' && y === v.life) d = book - v.salvage
        d = Math.max(0, Math.min(d, book - v.salvage))
        book -= d
        rows.push([y, money(d), money(book)])
      }
      return { rows: [row('Year 1 depreciation', rows[0][1], { primary: true }), row('Total depreciation', money(v.cost - v.salvage))], table: { title: 'Schedule', columns: ['Year', 'Depreciation', 'Book value'], rows } }
    },
  },
  {
    id: 'apr-apy', title: 'APR ↔ APY', group: G, keywords: 'apr apy effective annual rate nominal rate compounding ear',
    desc: 'Convert a nominal rate to the effective annual yield and back.',
    fields: [F.sel('mode', 'Convert', [['apy', 'APR → APY'], ['apr', 'APY → APR']]), F.num('x', 'Rate (%)', 5), F.num('n', 'Compounding periods per year', 12)],
    run(v) {
      req(v.x, v.n); check(v.n > 0, 'Periods must be positive')
      const r = v.x / 100
      if (v.mode === 'apy') return [row('APY', pct(((1 + r / v.n) ** v.n - 1) * 100, 4), { primary: true }), row('Continuous compounding APY', pct((Math.exp(r) - 1) * 100, 4))]
      return [row('APR', pct(v.n * ((1 + r) ** (1 / v.n) - 1) * 100, 4), { primary: true })]
    },
  },
  {
    id: 'commission', title: 'Commission', group: G, keywords: 'commission sales rate earnings',
    desc: 'Commission earned on a sale.',
    fields: [F.num('sale', 'Sale amount ($)', 12500), F.num('rate', 'Commission rate (%)', 6), F.num('split', 'Your share of it (%)', 100)],
    run(v) { req(v.sale, v.rate); const c = (v.sale * v.rate) / 100; const s = given(v.split) ? v.split : 100; return [row('Your commission', money((c * s) / 100), { primary: true }), row('Total commission', money(c))] },
  },
  {
    id: 'rule-72', title: 'Rule of 72 / doubling time', group: G, keywords: 'rule of 72 doubling time how long to double money',
    desc: 'How long until an investment doubles.',
    fields: [F.num('rate', 'Annual return (%)', 8)],
    run(v) { req(v.rate); check(v.rate > 0, 'Rate must be positive'); return [row('Exact doubling time', fmt(Math.log(2) / Math.log(1 + v.rate / 100), { digits: 4 }) + ' years', { primary: true }), row('Rule of 72 estimate', fmt(72 / v.rate, { digits: 4 }) + ' years')] },
  },
]
