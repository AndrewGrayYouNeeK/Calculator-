import { F, req, check, given, row, parseDate, DAY, longDate, parseHMS, hms, parseClock, clock, todayISO } from './helpers.js'
import { fmt } from '../lib/format.js'

const G = 'Health'
const unitSel = F.sel('units', 'Units', [['imperial', 'US (lb, ft/in)'], ['metric', 'Metric (kg, cm)']])
const isImp = (v) => v.units === 'imperial'
const isMet = (v) => v.units === 'metric'
const weightFields = [F.num('lb', 'Weight (lb)', 180, { show: isImp }), F.num('kg', 'Weight (kg)', 80, { show: isMet })]
const heightFields = [F.num('ft', 'Height (ft)', 5, { show: isImp }), F.num('inch', 'Height (in)', 10, { show: isImp }), F.num('cm', 'Height (cm)', 178, { show: isMet })]
function body(v) {
  const kg = isImp(v) ? v.lb * 0.45359237 : v.kg
  const cm = isImp(v) ? (v.ft * 12 + (given(v.inch) ? v.inch : 0)) * 2.54 : v.cm
  req(kg, cm); check(kg > 0 && cm > 0, 'Weight and height must be positive')
  return { kg, cm }
}
const sexSel = F.sel('sex', 'Sex', [['m', 'Male'], ['f', 'Female']])

export function bmiCategory(b) {
  return b < 18.5 ? 'Underweight' : b < 25 ? 'Healthy weight' : b < 30 ? 'Overweight' : b < 35 ? 'Obesity (class 1)' : b < 40 ? 'Obesity (class 2)' : 'Obesity (class 3)'
}
const ACT = [['1.2', 'Sedentary (little or no exercise)'], ['1.375', 'Light (1–3 days/week)'], ['1.55', 'Moderate (3–5 days/week)'], ['1.725', 'Very active (6–7 days/week)'], ['1.9', 'Extra active (physical job + training)']]
const kgOut = (kg, v) => (isImp(v) ? fmt(kg / 0.45359237, { digits: 4 }) + ' lb' : fmt(kg, { digits: 4 }) + ' kg')

export default [
  {
    id: 'bmi', title: 'BMI (body mass index)', group: G, keywords: 'bmi body mass index weight height obesity healthy weight',
    desc: 'Adult BMI with WHO categories and healthy weight range.',
    fields: [unitSel, ...weightFields, ...heightFields],
    run(v) {
      const { kg, cm } = body(v)
      const m = cm / 100, b = kg / (m * m)
      return [row('BMI', fmt(b, { maxDecimals: 1 }), { primary: true }), row('Category', bmiCategory(b)), row('Healthy weight for your height', kgOut(18.5 * m * m, v) + ' – ' + kgOut(24.9 * m * m, v))]
    },
  },
  {
    id: 'bmr', title: 'BMR & TDEE (calories)', group: G, keywords: 'bmr tdee calories per day metabolism maintenance calories weight loss mifflin st jeor',
    desc: 'Basal metabolic rate (Mifflin–St Jeor) and daily calorie needs.',
    fields: [unitSel, sexSel, F.num('age', 'Age (years)', 35), ...weightFields, ...heightFields, F.sel('act', 'Activity level', ACT, '1.55')],
    run(v) {
      const { kg, cm } = body(v); req(v.age)
      const bmr = 10 * kg + 6.25 * cm - 5 * v.age + (v.sex === 'm' ? 5 : -161)
      const tdee = bmr * +v.act
      const r = (x) => fmt(Math.round(x)) + ' kcal/day'
      return [row('Maintenance (TDEE)', r(tdee), { primary: true }), row('BMR', r(bmr)), row('Lose ~0.5 kg (1 lb) / week', r(tdee - 500)), row('Lose ~1 kg (2 lb) / week', r(tdee - 1000)), row('Gain ~0.5 kg (1 lb) / week', r(tdee + 500))]
    },
  },
  {
    id: 'body-fat', title: 'Body fat % (US Navy)', group: G, keywords: 'body fat percentage navy method waist neck hip lean mass',
    desc: 'Estimate from tape measurements (US Navy circumference method).',
    fields: [F.sel('u', 'Measurement units', [['in', 'Inches'], ['cm', 'Centimetres']]), sexSel, F.num('h', 'Height', 70), F.num('neck', 'Neck', 15), F.num('waist', 'Waist (at navel)', 34), F.num('hip', 'Hip (women)', 38, { show: (v) => v.sex === 'f' }), F.num('w', 'Weight (lb or kg, optional)', '')],
    run(v) {
      req(v.h, v.neck, v.waist)
      const k = v.u === 'cm' ? 1 / 2.54 : 1
      const h = v.h * k, n = v.neck * k, w = v.waist * k
      let bf
      if (v.sex === 'm') { check(w > n, 'Waist must be larger than neck'); bf = 86.01 * Math.log10(w - n) - 70.041 * Math.log10(h) + 36.76 } else { req(v.hip); const hp = v.hip * k; check(w + hp > n, 'Check your measurements'); bf = 163.205 * Math.log10(w + hp - n) - 97.684 * Math.log10(h) - 78.387 }
      const cat = v.sex === 'm' ? (bf < 6 ? 'Essential fat' : bf < 14 ? 'Athletes' : bf < 18 ? 'Fitness' : bf < 25 ? 'Average' : 'Obese') : (bf < 14 ? 'Essential fat' : bf < 21 ? 'Athletes' : bf < 25 ? 'Fitness' : bf < 32 ? 'Average' : 'Obese')
      const out = [row('Body fat', fmt(bf, { maxDecimals: 1 }) + '%', { primary: true }), row('Category (ACE)', cat)]
      if (given(v.w)) out.push(row('Fat mass', fmt((v.w * bf) / 100, { maxDecimals: 1 })), row('Lean mass', fmt(v.w * (1 - bf / 100), { maxDecimals: 1 })))
      return out
    },
  },
  {
    id: 'pace', title: 'Running pace & race predictor', group: G, keywords: 'pace running speed min per mile min per km marathon 5k race time predictor',
    desc: 'Pace and speed from distance and time, plus predicted race times (Riegel).',
    fields: [F.num('d', 'Distance', 5), F.sel('u', 'Unit', [['km', 'Kilometres'], ['mi', 'Miles']]), F.text('t', 'Time (h:mm:ss)', '0:25:00')],
    run(v) {
      req(v.d); check(v.d > 0, 'Distance must be positive')
      const s = parseHMS(v.t); check(s > 0, 'Time must be positive')
      const km = v.u === 'km' ? v.d : v.d * 1.609344
      const perKm = s / km, perMi = perKm * 1.609344
      const pred = [['5K', 5], ['10K', 10], ['Half marathon', 21.0975], ['Marathon', 42.195]].map(([n, d]) => row(n, hms(Math.round(s * (d / km) ** 1.06))))
      return [row('Pace', hms(Math.round(perKm)).replace(/^0:0?/, '') + ' /km · ' + hms(Math.round(perMi)).replace(/^0:0?/, '') + ' /mi', { primary: true }), row('Speed', fmt(km / (s / 3600), { maxDecimals: 2 }) + ' km/h · ' + fmt(km / 1.609344 / (s / 3600), { maxDecimals: 2 }) + ' mph'), ...pred]
    },
  },
  {
    id: 'water', title: 'Daily water intake', group: G, keywords: 'water intake hydration how much water to drink per day',
    desc: 'A common rule of thumb: ½ oz per lb of body weight + 12 oz per 30 min of exercise.',
    fields: [F.num('lb', 'Body weight (lb)', 170), F.num('ex', 'Exercise (minutes/day)', 30)],
    run(v) {
      req(v.lb)
      const oz = v.lb * 0.5 + ((given(v.ex) ? v.ex : 0) / 30) * 12
      return [row('Water per day', fmt(oz, { maxDecimals: 0 }) + ' fl oz', { primary: true }), row('Litres', fmt(oz * 0.0295735295625, { maxDecimals: 2 }) + ' L'), row('8-oz glasses', fmt(oz / 8, { maxDecimals: 1 }))]
    },
  },
  {
    id: 'due-date', title: 'Pregnancy due date', group: G, keywords: 'due date pregnancy conception gestational age weeks pregnant lmp trimester',
    desc: 'Estimated due date from the first day of the last menstrual period (Naegele’s rule).',
    fields: [F.date('lmp', 'First day of last period', todayISO(new Date(Date.now() - 70 * DAY))), F.num('cycle', 'Cycle length (days)', 28)],
    run(v) {
      const l = parseDate(v.lmp), c = given(v.cycle) ? v.cycle : 28
      check(c >= 15 && c <= 60, 'Cycle length should be between 15 and 60 days')
      const due = l + (280 + (c - 28)) * DAY
      const conc = l + (14 + (c - 28)) * DAY
      const now = parseDate(todayISO())
      const ga = Math.round((now - l) / DAY) - (c - 28)
      const wk = Math.floor(ga / 7)
      const out = [row('Estimated due date', longDate(due), { primary: true }), row('Estimated conception', longDate(conc))]
      if (ga >= 0 && ga <= 300) out.push(row('Today you are', wk + ' weeks ' + (ga % 7) + ' days'), row('Trimester', wk < 13 ? 'First' : wk < 27 ? 'Second' : 'Third'), row('Days to go', Math.max(0, Math.round((due - now) / DAY))))
      return out
    },
  },
  {
    id: 'ideal-weight', title: 'Ideal body weight', group: G, keywords: 'ideal weight devine robinson miller hamwi',
    desc: 'Four classic formulas based on height and sex.',
    fields: [sexSel, F.num('ft', 'Height (ft)', 5), F.num('inch', 'Height (in)', 10)],
    run(v) {
      req(v.ft); const inches = v.ft * 12 + (given(v.inch) ? v.inch : 0), over = Math.max(0, inches - 60)
      const m = v.sex === 'm'
      const f = (a, b) => { const kg = a + b * over; return fmt(kg / 0.45359237, { maxDecimals: 1 }) + ' lb (' + fmt(kg, { maxDecimals: 1 }) + ' kg)' }
      return [row('Devine (1974)', m ? f(50, 2.3) : f(45.5, 2.3), { primary: true }), row('Robinson (1983)', m ? f(52, 1.9) : f(49, 1.7)), row('Miller (1983)', m ? f(56.2, 1.41) : f(53.1, 1.36)), row('Hamwi (1964)', m ? f(48, 2.7) : f(45.5, 2.2))]
    },
  },
  {
    id: 'calories-burned', title: 'Calories burned (MET)', group: G, keywords: 'calories burned exercise met walking running cycling swimming',
    desc: 'Estimate = MET × 3.5 × kg ÷ 200 × minutes.',
    fields: [F.sel('met', 'Activity', [['3.5', 'Walking (3 mph)'], ['5', 'Walking briskly (4 mph)'], ['8.3', 'Running (5 mph)'], ['11', 'Running (7.5 mph)'], ['7.5', 'Cycling (moderate)'], ['10', 'Cycling (fast)'], ['6', 'Swimming (leisure)'], ['8', 'Swimming laps'], ['5', 'Weight training'], ['7.3', 'Aerobics'], ['3', 'Yoga'], ['12.3', 'Jump rope'], ['4', 'Gardening'], ['8', 'Hiking']]),
      F.num('lb', 'Body weight (lb)', 170), F.num('min', 'Duration (minutes)', 45)],
    run(v) { req(v.lb, v.min); const kcal = ((+v.met * 3.5 * v.lb * 0.45359237) / 200) * v.min; return [row('Calories burned', fmt(Math.round(kcal)) + ' kcal', { primary: true }), row('Per minute', fmt(kcal / v.min, { maxDecimals: 1 }) + ' kcal')] },
  },
  {
    id: 'heart-rate', title: 'Heart rate zones', group: G, keywords: 'heart rate zones max heart rate karvonen training zones target heart rate',
    desc: 'Max heart rate and Karvonen training zones.',
    fields: [F.num('age', 'Age', 40), F.num('rest', 'Resting heart rate (bpm)', 60)],
    run(v) {
      req(v.age)
      const max = 220 - v.age, tanaka = 208 - 0.7 * v.age, rest = given(v.rest) ? v.rest : 0
      const z = (lo, hi) => Math.round(rest + (max - rest) * lo) + '–' + Math.round(rest + (max - rest) * hi) + ' bpm'
      return {
        rows: [row('Max heart rate (220 − age)', max + ' bpm', { primary: true }), row('Max heart rate (Tanaka)', Math.round(tanaka) + ' bpm')],
        table: { title: 'Training zones' + (rest ? ' (Karvonen)' : ''), columns: ['Zone', 'Intensity', 'Heart rate'], rows: [['1 – Recovery', '50–60%', z(0.5, 0.6)], ['2 – Endurance', '60–70%', z(0.6, 0.7)], ['3 – Aerobic', '70–80%', z(0.7, 0.8)], ['4 – Threshold', '80–90%', z(0.8, 0.9)], ['5 – Maximum', '90–100%', z(0.9, 1)]] },
      }
    },
  },
  {
    id: 'lean-mass', title: 'Lean body mass', group: G, keywords: 'lean body mass boer fat free mass',
    desc: 'Boer formula.',
    fields: [sexSel, F.num('kg', 'Weight (kg)', 80), F.num('cm', 'Height (cm)', 178)],
    run(v) { req(v.kg, v.cm); const l = v.sex === 'm' ? 0.407 * v.kg + 0.267 * v.cm - 19.2 : 0.252 * v.kg + 0.473 * v.cm - 48.3; return [row('Lean body mass', fmt(l, { maxDecimals: 1 }) + ' kg', { primary: true }), row('Body fat (implied)', fmt((1 - l / v.kg) * 100, { maxDecimals: 1 }) + '%')] },
  },
  {
    id: 'protein', title: 'Protein intake', group: G, keywords: 'protein grams per day intake muscle diet',
    desc: 'Daily protein ranges by goal (g per kg of body weight).',
    fields: [F.num('lb', 'Body weight (lb)', 170), F.sel('goal', 'Goal', [['0.8,1.0', 'General health (RDA)'], ['1.2,1.7', 'Active / endurance'], ['1.6,2.2', 'Building muscle'], ['1.2,1.5', 'Older adult']])],
    run(v) { req(v.lb); const kg = v.lb * 0.45359237; const [a, b] = v.goal.split(',').map(Number); return [row('Protein per day', Math.round(kg * a) + '–' + Math.round(kg * b) + ' g', { primary: true })] },
  },
  {
    id: 'waist-height', title: 'Waist-to-height ratio', group: G, keywords: 'waist to height ratio whtr health risk',
    desc: 'Keep your waist under half your height.',
    fields: [F.num('w', 'Waist', 34), F.num('h', 'Height (same unit)', 70)],
    run(v) { req(v.w, v.h); const r = v.w / v.h; return [row('Ratio', fmt(r, { maxDecimals: 3 }), { primary: true }), row('Assessment', r < 0.4 ? 'Low' : r < 0.5 ? 'Healthy' : r < 0.6 ? 'Increased risk' : 'High risk')] },
  },
  {
    id: 'sleep', title: 'Sleep cycle calculator', group: G, keywords: 'sleep cycles bedtime wake up time 90 minutes rem',
    desc: 'Bedtimes that let you wake between 90-minute cycles (allows 15 min to fall asleep).',
    fields: [F.time('wake', 'I want to wake up at', '06:30')],
    run(v) {
      const w = parseClock(v.wake)
      return [6, 5, 4, 3].map((c, i) => row(c + ' cycles (' + c * 1.5 + ' h)', clock(w - c * 90 - 15), { primary: i < 2 }))
    },
  },
]
