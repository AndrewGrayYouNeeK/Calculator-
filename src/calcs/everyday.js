import { F, req, check, given, row, parseDate, DAY, iso, longDate, ymd, addMonths, parseHMS, hms, parseClock, todayISO, WEEKDAYS } from './helpers.js'
import { fmt, money, pct } from '../lib/format.js'

const G = 'Everyday'

export default [
  {
    id: 'percentage', title: 'Percentage calculator', group: G, keywords: 'percent percentage of what percent increase decrease change difference',
    desc: 'Every common percentage question in one place.',
    fields: [
      F.sel('mode', 'Question', [
        ['of', 'What is X% of Y?'], ['what', 'X is what % of Y?'], ['whole', 'X is Y% of what?'], ['change', '% change from X to Y'],
        ['inc', 'Increase Y by X%'], ['dec', 'Decrease Y by X%'], ['diff', '% difference between X and Y'],
      ]),
      F.num('x', 'X', 15), F.num('y', 'Y', 200),
    ],
    run({ mode, x, y }) {
      req(x, y)
      switch (mode) {
        case 'of': return [row(fmt(x) + '% of ' + fmt(y), (x / 100) * y, { primary: true })]
        case 'what': check(y !== 0, 'Y cannot be 0'); return [row(fmt(x) + ' is', pct((x / y) * 100, 6) + ' of ' + fmt(y), { primary: true })]
        case 'whole': check(y !== 0, 'Y cannot be 0'); return [row(fmt(x) + ' is ' + fmt(y) + '% of', x / (y / 100), { primary: true })]
        case 'change': check(x !== 0, 'X cannot be 0'); { const c = ((y - x) / Math.abs(x)) * 100; return [row('Change', (c >= 0 ? '+' : '') + pct(c, 6), { primary: true }), row('Difference', y - x)] }
        case 'inc': return [row('Result', y * (1 + x / 100), { primary: true }), row('Increase', (y * x) / 100)]
        case 'dec': return [row('Result', y * (1 - x / 100), { primary: true }), row('Decrease', (y * x) / 100)]
        case 'diff': check(x + y !== 0, 'X + Y cannot be 0'); return [row('Percent difference', pct((Math.abs(x - y) / ((x + y) / 2)) * 100, 6), { primary: true })]
      }
    },
  },
  {
    id: 'tip', title: 'Tip & bill splitter', group: G, keywords: 'tip gratuity restaurant split bill per person',
    desc: 'Tip amount, total, and each person’s share.',
    fields: [F.num('bill', 'Bill amount ($)', 86.4), F.num('tip', 'Tip %', 18), F.num('people', 'Number of people', 3), F.sel('round', 'Round each share', [['no', 'No'], ['up', 'Up to the next dollar']])],
    run(v) {
      req(v.bill, v.tip, v.people); check(v.people >= 1 && Number.isInteger(v.people), 'People must be a whole number ≥ 1')
      const tip = (v.bill * v.tip) / 100, total = v.bill + tip
      let each = total / v.people
      if (v.round === 'up') each = Math.ceil(each - 1e-9)
      return [row('Per person', money(each), { primary: true }), row('Tip', money(tip)), row('Total', money(total)), row('Tip per person', money(tip / v.people)),
        ...(v.round === 'up' ? [row('Total collected', money(each * v.people))] : [])]
    },
  },
  {
    id: 'discount', title: 'Discount & sale price', group: G, keywords: 'discount sale percent off coupon savings stacked',
    desc: 'Price after one or two stacked discounts.',
    fields: [F.num('price', 'Original price ($)', 120), F.num('d1', 'Discount %', 25), F.num('d2', 'Extra discount % (optional)', '')],
    run(v) {
      req(v.price, v.d1)
      let p = v.price * (1 - v.d1 / 100)
      if (given(v.d2)) p *= 1 - v.d2 / 100
      return [row('Sale price', money(p), { primary: true }), row('You save', money(v.price - p)), row('Effective discount', pct(((v.price - p) / v.price) * 100))]
    },
  },
  {
    id: 'sales-tax', title: 'Sales tax', group: G, keywords: 'sales tax vat gst add remove tax inclusive exclusive',
    desc: 'Add tax to a price, or pull the tax out of a tax-inclusive total.',
    fields: [F.num('amount', 'Amount ($)', 49.99), F.num('rate', 'Tax rate %', 7), F.sel('mode', 'Amount is', [['add', 'Before tax (add tax)'], ['remove', 'Tax included (remove tax)']])],
    run(v) {
      req(v.amount, v.rate)
      if (v.mode === 'add') { const t = (v.amount * v.rate) / 100; return [row('Total with tax', money(v.amount + t), { primary: true }), row('Tax', money(t))] }
      const net = v.amount / (1 + v.rate / 100)
      return [row('Price before tax', money(net), { primary: true }), row('Tax', money(v.amount - net))]
    },
  },
  {
    id: 'date-diff', title: 'Days between dates', group: G, keywords: 'date difference days between countdown weeks months business days',
    desc: 'Time between two dates, including business days.',
    fields: [F.date('a', 'Start date'), F.date('b', 'End date', todayISO(new Date(Date.now() + 100 * DAY))), F.sel('inc', 'Include end date', [['no', 'No'], ['yes', 'Yes (+1 day)']])],
    run(v) {
      let a = parseDate(v.a), b = parseDate(v.b)
      const sign = b < a ? -1 : 1
      if (b < a) [a, b] = [b, a]
      let days = Math.round((b - a) / DAY)
      const extra = v.inc === 'yes' ? 1 : 0
      days += extra
      let biz = 0
      for (let t = a; t < b + extra * DAY; t += DAY) { const w = new Date(t).getUTCDay(); if (w !== 0 && w !== 6) biz++ }
      const c = ymd(a, b + extra * DAY)
      return [row('Days', fmt(days * sign), { primary: true }), row('Weeks', fmt(Math.floor(days / 7)) + ' weeks ' + (days % 7) + ' days'),
        row('Calendar', c.y + ' years, ' + c.m + ' months, ' + c.d + ' days'), row('Business days (Mon–Fri)', biz), row('Hours', days * 24), row('Minutes', days * 1440)]
    },
  },
  {
    id: 'date-add', title: 'Add or subtract days', group: G, keywords: 'date add days weeks months years subtract future past date calculator',
    desc: 'Find the date that is a certain amount of time before or after another.',
    fields: [F.date('d', 'Start date'), F.sel('op', 'Operation', [['+', 'Add'], ['-', 'Subtract']]), F.num('y', 'Years', 0), F.num('m', 'Months', 0), F.num('w', 'Weeks', 0), F.num('days', 'Days', 90)],
    run(v) {
      const s = v.op === '-' ? -1 : 1
      const n = (x) => (given(x) ? x : 0)
      let t = parseDate(v.d)
      const months = s * (n(v.y) * 12 + n(v.m)), days = s * (n(v.w) * 7 + n(v.days))
      check(Math.abs(months) < 1e5 && Math.abs(days) < 1e8, 'That is too far away to calculate')
      t = addMonths(t, Math.trunc(months))
      t += days * DAY
      check(Number.isFinite(t) && !Number.isNaN(new Date(t).getTime()), 'That date is out of range')
      return [row('Result', longDate(t), { primary: true }), row('ISO date', iso(t))]
    },
  },
  {
    id: 'age', title: 'Age calculator', group: G, keywords: 'age birthday how old born years months days next birthday',
    desc: 'Exact age, days lived and next birthday.',
    fields: [F.date('birth', 'Date of birth', '1990-06-15'), F.date('at', 'Age on')],
    run(v) {
      const b = parseDate(v.birth), t = parseDate(v.at)
      check(t >= b, 'The birth date must be before the “age on” date')
      const c = ymd(b, t)
      const B = new Date(b)
      let next = Date.UTC(new Date(t).getUTCFullYear(), B.getUTCMonth(), B.getUTCDate())
      if (next < t) next = Date.UTC(new Date(t).getUTCFullYear() + 1, B.getUTCMonth(), B.getUTCDate())
      const days = Math.round((t - b) / DAY)
      return [row('Age', c.y + ' years, ' + c.m + ' months, ' + c.d + ' days', { primary: true }), row('Total months', c.y * 12 + c.m), row('Total weeks', Math.floor(days / 7)), row('Total days', days),
        row('Born on a', WEEKDAYS[B.getUTCDay()]), row('Next birthday', next === t ? 'Today! 🎉' : 'in ' + Math.round((next - t) / DAY) + ' days (' + longDate(next) + ')')]
    },
  },
  {
    id: 'time-duration', title: 'Time duration (clock)', group: G, keywords: 'hours between times shift length work hours timesheet duration overnight',
    desc: 'Hours and minutes between two clock times (handles overnight).',
    fields: [F.time('a', 'Start time', '09:15'), F.time('b', 'End time', '17:45'), F.num('brk', 'Break (minutes)', 30)],
    run(v) {
      let d = parseClock(v.b) - parseClock(v.a)
      if (d < 0) d += 1440
      if (given(v.brk)) d -= v.brk
      check(d >= 0, 'Break is longer than the time span')
      return [row('Duration', Math.floor(d / 60) + ' h ' + (d % 60) + ' min', { primary: true }), row('Decimal hours', d / 60), row('Minutes', d)]
    },
  },
  {
    id: 'time-add', title: 'Time calculator (h:m:s)', group: G, keywords: 'add subtract hours minutes seconds time arithmetic',
    desc: 'Add or subtract durations written as h:mm:ss.',
    fields: [F.text('a', 'Time 1', '1:45:30'), F.sel('op', 'Operation', [['+', '+'], ['-', '−']]), F.text('b', 'Time 2', '0:32:50')],
    run(v) {
      const s = parseHMS(v.a) + (v.op === '-' ? -1 : 1) * parseHMS(v.b)
      return [row('Result', hms(s), { primary: true }), row('Total seconds', s), row('Total minutes', s / 60), row('Decimal hours', s / 3600)]
    },
  },
  {
    id: 'unit-price', title: 'Unit price comparison', group: G, keywords: 'unit price compare cheaper better deal grocery per ounce price per item',
    desc: 'Which size is the better deal?',
    fields: [F.num('p1', 'Item A price ($)', 3.49), F.num('q1', 'Item A quantity', 12), F.num('p2', 'Item B price ($)', 5.99), F.num('q2', 'Item B quantity', 24)],
    run(v) {
      req(v.p1, v.q1, v.p2, v.q2); check(v.q1 > 0 && v.q2 > 0, 'Quantities must be positive')
      const u1 = v.p1 / v.q1, u2 = v.p2 / v.q2
      const best = u1 === u2 ? 'Same price per unit' : u1 < u2 ? 'Item A is cheaper by ' + pct(((u2 - u1) / u2) * 100) : 'Item B is cheaper by ' + pct(((u1 - u2) / u1) * 100)
      return [row('Better deal', best, { primary: true }), row('Item A per unit', '$' + fmt(u1, { digits: 6 })), row('Item B per unit', '$' + fmt(u2, { digits: 6 }))]
    },
  },
  {
    id: 'fuel-cost', title: 'Trip fuel cost', group: G, keywords: 'gas cost trip fuel mileage road trip mpg gallons',
    desc: 'How much fuel a trip needs and what it costs.',
    fields: [F.sel('sys', 'Units', [['us', 'Miles, mpg, $/gallon'], ['metric', 'Kilometres, L/100 km, $/litre']]), F.num('dist', 'Distance', 350), F.num('eff', 'Fuel economy', 28), F.num('price', 'Fuel price', 3.29), F.sel('rt', 'Round trip?', [['no', 'One way'], ['yes', 'Round trip']])],
    run(v) {
      req(v.dist, v.eff, v.price); check(v.eff > 0, 'Fuel economy must be positive')
      const d = v.dist * (v.rt === 'yes' ? 2 : 1)
      const fuel = v.sys === 'us' ? d / v.eff : (d * v.eff) / 100
      return [row('Fuel cost', money(fuel * v.price), { primary: true }), row('Fuel needed', fmt(fuel, { digits: 5 }) + (v.sys === 'us' ? ' gal' : ' L')), row('Cost per ' + (v.sys === 'us' ? 'mile' : 'km'), money((fuel * v.price) / d))]
    },
  },
  {
    id: 'wage', title: 'Hourly ↔ salary', group: G, keywords: 'salary hourly wage annual income pay per hour per year paycheck',
    desc: 'Convert between hourly pay and annual salary (before tax).',
    fields: [F.sel('mode', 'I know my', [['h', 'Hourly wage'], ['y', 'Annual salary']]), F.num('x', 'Amount ($)', 25), F.num('hpw', 'Hours per week', 40), F.num('wpy', 'Weeks per year', 52)],
    run(v) {
      req(v.x, v.hpw, v.wpy)
      const hourly = v.mode === 'h' ? v.x : v.x / (v.hpw * v.wpy)
      const year = hourly * v.hpw * v.wpy
      return [row(v.mode === 'h' ? 'Annual salary' : 'Hourly wage', money(v.mode === 'h' ? year : hourly), { primary: true }), row('Monthly', money(year / 12)), row('Semi-monthly', money(year / 24)), row('Bi-weekly', money(year / 26)), row('Weekly', money(year / 52)), row('Daily (5-day week)', money((hourly * v.hpw) / 5))]
    },
  },
  {
    id: 'electricity', title: 'Electricity cost', group: G, keywords: 'electricity cost kwh watts appliance power bill energy usage',
    desc: 'What an appliance costs to run.',
    fields: [F.num('w', 'Power (watts)', 1500), F.num('h', 'Hours per day', 3), F.num('rate', 'Rate ($ per kWh)', 0.15)],
    run(v) {
      req(v.w, v.h, v.rate)
      const kwh = (v.w * v.h) / 1000
      return [row('Cost per day', money(kwh * v.rate), { primary: true }), row('Cost per month (30 days)', money(kwh * v.rate * 30)), row('Cost per year', money(kwh * v.rate * 365)), row('Energy per day', fmt(kwh) + ' kWh')]
    },
  },
  {
    id: 'day-of-year', title: 'Day of year & week number', group: G, keywords: 'day of year week number iso week leap year quarter weekday',
    desc: 'Facts about any date.',
    fields: [F.date('d', 'Date')],
    run(v) {
      const t = parseDate(v.d), D = new Date(t), y = D.getUTCFullYear()
      const doy = Math.round((t - Date.UTC(y, 0, 1)) / DAY) + 1
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
      // ISO-8601 week: the week containing the year's first Thursday is week 1
      const th = t + (3 - ((D.getUTCDay() + 6) % 7)) * DAY
      const wk = 1 + Math.floor((th - Date.UTC(new Date(th).getUTCFullYear(), 0, 1)) / DAY / 7)
      return [row('Day of year', doy, { primary: true }), row('Weekday', WEEKDAYS[D.getUTCDay()]), row('ISO week', wk), row('Quarter', 'Q' + (Math.floor(D.getUTCMonth() / 3) + 1)), row('Days left in year', (leap ? 366 : 365) - doy), row('Leap year?', leap ? 'Yes' : 'No')]
    },
  },
]
