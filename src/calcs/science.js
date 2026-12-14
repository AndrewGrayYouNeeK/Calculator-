import { F, req, check, given, row } from './helpers.js'
import { fmt } from '../lib/format.js'
import { parseList } from '../lib/format.js'

const G = 'Science & Engineering'
const SG = 9.80665
const toF = (c) => (c * 9) / 5 + 32
const toC = (f) => ((f - 32) * 5) / 9
const deg = (x) => (x * Math.PI) / 180
const known = (v, keys) => keys.filter((k) => given(v[k]))

// engineering notation with SI prefix
const PFX = [[1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']]
export function si(x, unit) {
  if (!Number.isFinite(x)) return fmt(x)
  x = Number(x.toPrecision(12))
  if (x === 0) return '0 ' + unit
  const a = Math.abs(x)
  const p = PFX.find(([f]) => a >= f) || PFX[PFX.length - 1]
  return fmt(x / p[0], { digits: 6 }) + ' ' + p[1] + unit
}

const COLORS = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'grey', 'white']
const MULT = { black: 1, brown: 10, red: 100, orange: 1e3, yellow: 1e4, green: 1e5, blue: 1e6, violet: 1e7, grey: 1e8, white: 1e9, gold: 0.1, silver: 0.01 }
const TOL = { brown: 1, red: 2, green: 0.5, blue: 0.25, violet: 0.1, grey: 0.05, gold: 5, silver: 10, none: 20 }
const TEMPCO = { black: 250, brown: 100, red: 50, orange: 15, yellow: 25, green: 20, blue: 10, violet: 5, grey: 1 }
const cap = (s) => s[0].toUpperCase() + s.slice(1)
const E12 = [1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2]
function nextE12(r) {
  const dec = 10 ** Math.floor(Math.log10(r))
  for (const k of [...E12, 10]) if (k * dec >= r - 1e-9) return k * dec
}

// SUVAT rules: [target, needs, fn]
const SUVAT = [
  ['v', ['u', 'a', 't'], (k) => k.u + k.a * k.t], ['u', ['v', 'a', 't'], (k) => k.v - k.a * k.t], ['a', ['u', 'v', 't'], (k) => (k.v - k.u) / k.t],
  ['s', ['u', 'v', 't'], (k) => ((k.u + k.v) * k.t) / 2], ['s', ['u', 'a', 't'], (k) => k.u * k.t + (k.a * k.t * k.t) / 2], ['s', ['v', 'a', 't'], (k) => k.v * k.t - (k.a * k.t * k.t) / 2],
  ['a', ['u', 's', 't'], (k) => (2 * (k.s - k.u * k.t)) / (k.t * k.t)], ['u', ['s', 'a', 't'], (k) => k.s / k.t - (k.a * k.t) / 2],
  ['v', ['u', 's', 't'], (k) => (2 * k.s) / k.t - k.u], ['u', ['v', 's', 't'], (k) => (2 * k.s) / k.t - k.v],
  ['t', ['u', 'v', 's'], (k) => (2 * k.s) / (k.u + k.v)], ['a', ['u', 'v', 's'], (k) => (k.v * k.v - k.u * k.u) / (2 * k.s)],
  ['v', ['u', 'a', 's'], (k) => Math.sqrt(k.u * k.u + 2 * k.a * k.s)], ['u', ['v', 'a', 's'], (k) => Math.sqrt(k.v * k.v - 2 * k.a * k.s)],
  ['t', ['u', 'v', 'a'], (k) => (k.a === 0 ? NaN : (k.v - k.u) / k.a)],
]
export function suvat(input) {
  const k = {}
  for (const x of ['s', 'u', 'v', 'a', 't']) if (given(input[x])) k[x] = input[x]
  check(Object.keys(k).length >= 3, 'Fill in any three of s, u, v, a, t')
  for (let pass = 0; pass < 5; pass++) for (const [tgt, needs, fn] of SUVAT) {
    if (k[tgt] === undefined && needs.every((n) => k[n] !== undefined)) { const r = fn(k); if (Number.isFinite(r)) k[tgt] = r }
  }
  check(['s', 'u', 'v', 'a', 't'].every((x) => k[x] !== undefined), 'Those values do not determine a unique answer')
  return k
}

export function heatIndexF(T, RH) {
  let hi = 0.5 * (T + 61 + (T - 68) * 1.2 + RH * 0.094)
  if ((hi + T) / 2 < 80) return hi
  hi = -42.379 + 2.04901523 * T + 10.14333127 * RH - 0.22475541 * T * RH - 0.00683783 * T * T - 0.05481717 * RH * RH + 0.00122874 * T * T * RH + 0.00085282 * T * RH * RH - 0.00000199 * T * T * RH * RH
  if (RH < 13 && T >= 80 && T <= 112) hi -= ((13 - RH) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17)
  else if (RH > 85 && T >= 80 && T <= 87) hi += ((RH - 85) / 10) * ((87 - T) / 5)
  return hi
}
export const windChillF = (T, V) => 35.74 + 0.6215 * T - 35.75 * V ** 0.16 + 0.4275 * T * V ** 0.16
export function dewPointC(T, RH) {
  const a = 17.625, b = 243.04
  const g = Math.log(RH / 100) + (a * T) / (b + T)
  return (b * g) / (a - g)
}

export default [
  {
    id: 'ohms-law', title: "Ohm's law & power", group: G, keywords: 'ohms law voltage current resistance power watts amps volts electrical V=IR P=VI',
    desc: 'Enter any two of voltage, current, resistance and power.',
    fields: [F.num('V', 'Voltage V (volts)', 12), F.num('I', 'Current I (amps)', ''), F.num('R', 'Resistance R (ohms)', 4), F.num('P', 'Power P (watts)', '')],
    run(v) {
      let { V, I, R, P } = v
      const k = known(v, ['V', 'I', 'R', 'P'])
      check(k.length === 2, 'Fill in exactly two values')
      const has = (a, b) => k.includes(a) && k.includes(b)
      if (has('V', 'I')) { R = V / I; P = V * I } else if (has('V', 'R')) { I = V / R; P = (V * V) / R } else if (has('V', 'P')) { I = P / V; R = (V * V) / P }
      else if (has('I', 'R')) { V = I * R; P = I * I * R } else if (has('I', 'P')) { V = P / I; R = P / (I * I) } else { V = Math.sqrt(P * R); I = Math.sqrt(P / R) }
      return [row('Voltage', si(V, 'V'), { primary: !k.includes('V') }), row('Current', si(I, 'A'), { primary: !k.includes('I') }), row('Resistance', si(R, 'Ω'), { primary: !k.includes('R') }), row('Power', si(P, 'W'), { primary: !k.includes('P') })]
    },
  },
  {
    id: 'resistor', title: 'Resistor color code', group: G, keywords: 'resistor color code bands 4 band 5 band 6 band ohms tolerance',
    desc: 'Decode 4-, 5- or 6-band resistors.',
    fields: [
      F.sel('bands', 'Bands', [['4', '4 bands'], ['5', '5 bands'], ['6', '6 bands']]),
      F.sel('b1', 'Band 1 (digit)', COLORS.slice(1).map((c) => [c, cap(c)]), 'brown'), F.sel('b2', 'Band 2 (digit)', COLORS.map((c) => [c, cap(c)]), 'black'),
      F.sel('b3', 'Band 3 (digit)', COLORS.map((c) => [c, cap(c)]), 'black', { show: (v) => v.bands !== '4' }),
      F.sel('mul', 'Multiplier', Object.keys(MULT).map((c) => [c, cap(c) + ' ×' + fmt(MULT[c])]), 'red'),
      F.sel('tol', 'Tolerance', Object.keys(TOL).map((c) => [c, (c === 'none' ? 'None' : cap(c)) + ' ±' + TOL[c] + '%']), 'gold'),
      F.sel('tc', 'Temperature coefficient', Object.keys(TEMPCO).map((c) => [c, cap(c) + ' ' + TEMPCO[c] + ' ppm/K']), 'brown', { show: (v) => v.bands === '6' }),
    ],
    run(v) {
      const digits = [v.b1, v.b2, ...(v.bands === '4' ? [] : [v.b3])].map((c) => COLORS.indexOf(c)).join('')
      const r = Number(digits) * MULT[v.mul], t = TOL[v.tol]
      const out = [row('Resistance', si(r, 'Ω') + ' ±' + t + '%', { primary: true }), row('Range', si(r * (1 - t / 100), 'Ω') + ' – ' + si(r * (1 + t / 100), 'Ω')), row('Exact', fmt(r) + ' Ω')]
      if (v.bands === '6') out.push(row('Temp. coefficient', TEMPCO[v.tc] + ' ppm/K'))
      return out
    },
  },
  {
    id: 'kinematics', title: 'Kinematics (SUVAT)', group: G, keywords: 'kinematics suvat motion displacement velocity acceleration time physics equations of motion',
    desc: 'Constant-acceleration motion. Fill in any three values (SI units).',
    fields: [F.num('s', 's – displacement (m)', ''), F.num('u', 'u – initial velocity (m/s)', 0), F.num('v', 'v – final velocity (m/s)', ''), F.num('a', 'a – acceleration (m/s²)', 9.81), F.num('t', 't – time (s)', 3)],
    run(v) {
      const k = suvat(v)
      const lab = { s: 'Displacement s', u: 'Initial velocity u', v: 'Final velocity v', a: 'Acceleration a', t: 'Time t' }
      const un = { s: 'm', u: 'm/s', v: 'm/s', a: 'm/s²', t: 's' }
      return ['s', 'u', 'v', 'a', 't'].map((x) => row(lab[x], fmt(k[x]) + ' ' + un[x], { primary: !given(v[x]) }))
    },
  },
  {
    id: 'newton', title: "Force (Newton's 2nd law)", group: G, keywords: 'force mass acceleration F = ma newtons',
    desc: 'F = m·a. Fill in any two.',
    fields: [F.num('F', 'Force (N)', ''), F.num('m', 'Mass (kg)', 10), F.num('a', 'Acceleration (m/s²)', 3)],
    run(v) {
      const k = known(v, ['F', 'm', 'a']); check(k.length === 2, 'Fill in exactly two values')
      let { F: f, m, a } = v
      if (!given(f)) f = m * a; else if (!given(m)) m = f / a; else a = f / m
      return [row('Force', fmt(f) + ' N', { primary: !k.includes('F') }), row('Mass', fmt(m) + ' kg', { primary: !k.includes('m') }), row('Acceleration', fmt(a) + ' m/s²', { primary: !k.includes('a') }), row('Force in lbf', fmt(f / 4.4482216152605) + ' lbf')]
    },
  },
  {
    id: 'energy', title: 'Kinetic & potential energy', group: G, keywords: 'kinetic energy potential energy momentum mass velocity height joules',
    desc: 'KE = ½mv², PE = mgh, p = mv.',
    fields: [F.num('m', 'Mass (kg)', 2), F.num('v', 'Velocity (m/s)', 10), F.num('h', 'Height (m)', 5), F.num('g', 'Gravity (m/s²)', SG)],
    run(v) {
      req(v.m, v.v); const g = given(v.g) ? v.g : SG, h = given(v.h) ? v.h : 0
      const ke = 0.5 * v.m * v.v ** 2, pe = v.m * g * h
      return [row('Kinetic energy', si(ke, 'J'), { primary: true }), row('Potential energy', si(pe, 'J')), row('Total mechanical energy', si(ke + pe, 'J')), row('Momentum', fmt(v.m * v.v) + ' kg·m/s'), row('Speed from falling h', fmt(Math.sqrt(2 * g * h)) + ' m/s')]
    },
  },
  {
    id: 'work-power', title: 'Work & power', group: G, keywords: 'work power force distance angle time joules watts',
    desc: 'W = F·d·cos θ, P = W / t.',
    fields: [F.num('F', 'Force (N)', 50), F.num('d', 'Distance (m)', 10), F.num('ang', 'Angle between force and motion (°)', 0), F.num('t', 'Time (s)', 5)],
    run(v) {
      req(v.F, v.d); const w = v.F * v.d * Math.cos(deg(given(v.ang) ? v.ang : 0))
      const out = [row('Work', si(Math.abs(w) < 1e-12 ? 0 : w, 'J'), { primary: true })]
      if (given(v.t) && v.t > 0) out.push(row('Power', si(w / v.t, 'W')), row('Horsepower', fmt(w / v.t / 745.6998715822702)))
      return out
    },
  },
  {
    id: 'momentum', title: 'Momentum & impulse', group: G, keywords: 'momentum impulse collision mass velocity',
    desc: 'p = m·v and impulse from a change in velocity.',
    fields: [F.num('m', 'Mass (kg)', 1200), F.num('v1', 'Initial velocity (m/s)', 20), F.num('v2', 'Final velocity (m/s)', 0), F.num('t', 'Over time (s)', 0.5)],
    run(v) {
      req(v.m, v.v1)
      const out = [row('Initial momentum', fmt(v.m * v.v1) + ' kg·m/s', { primary: true })]
      if (given(v.v2)) { const J = v.m * (v.v2 - v.v1); out.push(row('Impulse (Δp)', fmt(J) + ' N·s')); if (given(v.t) && v.t > 0) out.push(row('Average force', si(J / v.t, 'N'))) }
      return out
    },
  },
  {
    id: 'ideal-gas', title: 'Ideal gas law', group: G, keywords: 'ideal gas law PV = nRT pressure volume moles temperature chemistry',
    desc: 'PV = nRT. Choose what to solve for; R = 8.314462618 J/(mol·K).',
    fields: [F.sel('solve', 'Solve for', [['P', 'Pressure'], ['V', 'Volume'], ['n', 'Moles'], ['T', 'Temperature']]), F.num('P', 'Pressure (kPa)', 101.325, { show: (v) => v.solve !== 'P' }),
      F.num('V', 'Volume (L)', 22.414, { show: (v) => v.solve !== 'V' }), F.num('n', 'Amount (mol)', 1, { show: (v) => v.solve !== 'n' }), F.num('T', 'Temperature (K)', 273.15, { show: (v) => v.solve !== 'T' })],
    run(v) {
      const R = 8.314462618
      let { P, V, n, T } = v
      switch (v.solve) {
        case 'P': req(V, n, T); P = (n * R * T) / V; break
        case 'V': req(P, n, T); V = (n * R * T) / P; break
        case 'n': req(P, V, T); n = (P * V) / (R * T); break
        case 'T': req(P, V, n); T = (P * V) / (n * R); break
      }
      const res = { P: fmt(P) + ' kPa (' + fmt(P / 101.325) + ' atm)', V: fmt(V) + ' L', n: fmt(n) + ' mol', T: fmt(T) + ' K (' + fmt(T - 273.15) + ' °C)' }
      return [row({ P: 'Pressure', V: 'Volume', n: 'Moles', T: 'Temperature' }[v.solve], res[v.solve], { primary: true })]
    },
  },
  {
    id: 'density', title: 'Density, mass & volume', group: G, keywords: 'density mass volume rho specific gravity',
    desc: 'ρ = m / V. Fill in any two.',
    fields: [F.num('rho', 'Density (kg/m³)', ''), F.num('m', 'Mass (kg)', 7.85), F.num('V', 'Volume (m³)', 0.001)],
    run(v) {
      const k = known(v, ['rho', 'm', 'V']); check(k.length === 2, 'Fill in exactly two values')
      let { rho, m, V } = v
      if (!given(rho)) rho = m / V; else if (!given(m)) m = rho * V; else V = m / rho
      return [row('Density', fmt(rho) + ' kg/m³ (' + fmt(rho / 1000) + ' g/cm³)', { primary: !k.includes('rho') }), row('Mass', fmt(m) + ' kg', { primary: !k.includes('m') }), row('Volume', fmt(V) + ' m³ (' + fmt(V * 1000) + ' L)', { primary: !k.includes('V') }), row('Specific gravity (vs water)', fmt(rho / 999.97))]
    },
  },
  {
    id: 'half-life', title: 'Half-life & radioactive decay', group: G, keywords: 'half life decay exponential radioactive carbon dating remaining amount',
    desc: 'N = N₀ · (½)^(t / t½)',
    fields: [F.num('N0', 'Initial amount', 100), F.num('hl', 'Half-life', 5730), F.num('t', 'Time elapsed (same unit)', 10000)],
    run(v) {
      req(v.N0, v.hl, v.t); check(v.hl > 0, 'Half-life must be positive')
      const N = v.N0 * 0.5 ** (v.t / v.hl)
      return [row('Remaining', N, { primary: true }), row('Percent remaining', fmt((N / v.N0) * 100) + '%'), row('Half-lives elapsed', v.t / v.hl), row('Decay constant λ', Math.LN2 / v.hl), row('Mean lifetime τ', v.hl / Math.LN2)]
    },
  },
  {
    id: 'wave', title: 'Wavelength, frequency & photon energy', group: G, keywords: 'wavelength frequency speed of light photon energy planck wave period',
    desc: 'λ = v / f and E = h·f. Default wave speed is the speed of light.',
    fields: [F.sel('mode', 'I know the', [['f', 'Frequency (Hz)'], ['l', 'Wavelength (m)']]), F.num('x', 'Value', 5.45e14), F.num('c', 'Wave speed (m/s)', 299792458)],
    run(v) {
      req(v.x); check(v.x > 0, 'Value must be positive')
      const c = given(v.c) ? v.c : 299792458, h = 6.62607015e-34
      const f = v.mode === 'f' ? v.x : c / v.x, l = c / f
      return [row('Wavelength', si(l, 'm'), { primary: v.mode === 'f' }), row('Frequency', si(f, 'Hz'), { primary: v.mode === 'l' }), row('Period', si(1 / f, 's')), row('Photon energy', fmt(h * f) + ' J = ' + fmt((h * f) / 1.602176634e-19) + ' eV')]
    },
  },
  {
    id: 'dew-point', title: 'Dew point', group: G, keywords: 'dew point humidity relative humidity weather comfort',
    desc: 'Magnus formula (accurate within ~0.35 °C from −45 to 60 °C).',
    fields: [F.sel('u', 'Units', [['F', '°F'], ['C', '°C']]), F.num('T', 'Air temperature', 77), F.num('RH', 'Relative humidity (%)', 60)],
    run(v) {
      req(v.T, v.RH); check(v.RH > 0 && v.RH <= 100, 'Humidity must be 1–100%')
      const tc = v.u === 'F' ? toC(v.T) : v.T
      const dp = dewPointC(tc, v.RH), dpF = toF(dp)
      const feel = dpF < 55 ? 'Dry / comfortable' : dpF < 60 ? 'Pleasant' : dpF < 65 ? 'Getting sticky' : dpF < 70 ? 'Muggy' : dpF < 75 ? 'Oppressive' : 'Miserable'
      return [row('Dew point', v.u === 'F' ? fmt(dpF, { maxDecimals: 1 }) + ' °F' : fmt(dp, { maxDecimals: 1 }) + ' °C', { primary: true }), row('Other unit', v.u === 'F' ? fmt(dp, { maxDecimals: 1 }) + ' °C' : fmt(dpF, { maxDecimals: 1 }) + ' °F'), row('Comfort', feel)]
    },
  },
  {
    id: 'heat-index', title: 'Heat index', group: G, keywords: 'heat index feels like apparent temperature humidity nws',
    desc: 'NWS “feels like” temperature (Rothfusz regression).',
    fields: [F.sel('u', 'Units', [['F', '°F'], ['C', '°C']]), F.num('T', 'Air temperature', 90), F.num('RH', 'Relative humidity (%)', 60)],
    run(v) {
      req(v.T, v.RH)
      const tf = v.u === 'F' ? v.T : toF(v.T)
      const hi = heatIndexF(tf, v.RH)
      const risk = hi < 80 ? 'No significant risk' : hi < 91 ? 'Caution' : hi < 104 ? 'Extreme caution' : hi < 125 ? 'Danger' : 'Extreme danger'
      return [row('Heat index', v.u === 'F' ? fmt(hi, { maxDecimals: 0 }) + ' °F' : fmt(toC(hi), { maxDecimals: 1 }) + ' °C', { primary: true }), row('Risk level', risk)]
    },
  },
  {
    id: 'wind-chill', title: 'Wind chill', group: G, keywords: 'wind chill feels like cold weather frostbite nws',
    desc: 'NWS formula, valid at or below 50 °F (10 °C) with wind above 3 mph.',
    fields: [F.sel('u', 'Units', [['F', '°F and mph'], ['C', '°C and km/h']]), F.num('T', 'Air temperature', 20), F.num('V', 'Wind speed', 15)],
    run(v) {
      req(v.T, v.V)
      const tf = v.u === 'F' ? v.T : toF(v.T), mph = v.u === 'F' ? v.V : v.V / 1.609344
      check(tf <= 50 && mph > 3, 'Wind chill is only defined at ≤ 50 °F (10 °C) with wind > 3 mph (4.8 km/h)')
      const wc = windChillF(tf, mph)
      return [row('Wind chill', v.u === 'F' ? fmt(wc, { maxDecimals: 0 }) + ' °F' : fmt(toC(wc), { maxDecimals: 1 }) + ' °C', { primary: true })]
    },
  },
  {
    id: 'speed-of-sound', title: 'Speed of sound in air', group: G, keywords: 'speed of sound air temperature mach thunder lightning distance',
    desc: 'Depends on air temperature; also estimates lightning distance.',
    fields: [F.num('T', 'Air temperature (°C)', 20), F.num('sec', 'Seconds between flash and thunder', 5)],
    run(v) {
      req(v.T); const c = 331.3 * Math.sqrt(1 + v.T / 273.15)
      const out = [row('Speed of sound', fmt(c, { maxDecimals: 1 }) + ' m/s (' + fmt(c * 2.2369362920544, { maxDecimals: 1 }) + ' mph)', { primary: true })]
      if (given(v.sec)) out.push(row('Lightning distance', fmt((c * v.sec) / 1000, { maxDecimals: 2 }) + ' km (' + fmt((c * v.sec) / 1609.344, { maxDecimals: 2 }) + ' mi)'))
      return out
    },
  },
  {
    id: 'voltage-divider', title: 'Voltage divider', group: G, keywords: 'voltage divider resistors vout vin electronics',
    desc: 'Vout = Vin · R2 / (R1 + R2)',
    fields: [F.num('vin', 'Input voltage (V)', 12), F.num('r1', 'R1 (Ω)', 10000), F.num('r2', 'R2 (Ω)', 4700), F.num('load', 'Load resistance (Ω, optional)', '')],
    run(v) {
      req(v.vin, v.r1, v.r2)
      const r2 = given(v.load) && v.load > 0 ? (v.r2 * v.load) / (v.r2 + v.load) : v.r2
      const vout = (v.vin * r2) / (v.r1 + r2)
      return [row('Output voltage', si(vout, 'V'), { primary: true }), row('Divider current', si(v.vin / (v.r1 + r2), 'A')), row('Ratio', fmt(vout / v.vin)), row('Power in R1', si((v.vin - vout) ** 2 / v.r1, 'W'))]
    },
  },
  {
    id: 'resistors-sp', title: 'Series & parallel resistors', group: G, keywords: 'series parallel resistors equivalent resistance capacitors inductors combine',
    desc: 'Equivalent resistance (for capacitors, swap: series ↔ parallel).',
    fields: [F.text('list', 'Values (Ω)', '100, 220, 330')],
    run(v) {
      const xs = parseList(v.list); check(xs.length >= 1 && xs.every((x) => x > 0), 'Enter positive values')
      return [row('Series', si(xs.reduce((a, b) => a + b, 0), 'Ω'), { primary: true }), row('Parallel', si(1 / xs.reduce((a, b) => a + 1 / b, 0), 'Ω'), { primary: true })]
    },
  },
  {
    id: 'rc', title: 'Capacitor & RC time constant', group: G, keywords: 'capacitor rc time constant charge energy tau farad',
    desc: 'τ = RC, Q = CV, E = ½CV²',
    fields: [F.num('R', 'Resistance (Ω)', 10000), F.num('C', 'Capacitance (µF)', 100), F.num('V', 'Voltage (V)', 5)],
    run(v) {
      req(v.R, v.C); const C = v.C * 1e-6, tau = v.R * C
      const out = [row('Time constant τ', si(tau, 's'), { primary: true }), row('Charge to 63.2% (1τ)', si(tau, 's')), row('Essentially full (5τ, 99.3%)', si(5 * tau, 's')), row('Cutoff frequency', si(1 / (2 * Math.PI * tau), 'Hz'))]
      if (given(v.V)) out.push(row('Charge Q', si(C * v.V, 'C')), row('Stored energy', si(0.5 * C * v.V * v.V, 'J')))
      return out
    },
  },
  {
    id: 'led-resistor', title: 'LED resistor', group: G, keywords: 'led resistor current limiting forward voltage',
    desc: 'Current-limiting resistor for an LED.',
    fields: [F.num('vs', 'Supply voltage (V)', 5), F.num('vf', 'LED forward voltage (V)', 2), F.num('ma', 'LED current (mA)', 20), F.num('n', 'LEDs in series', 1)],
    run(v) {
      req(v.vs, v.vf, v.ma); check(v.ma > 0, 'LED current must be positive'); const n = given(v.n) ? v.n : 1, I = v.ma / 1000
      const drop = v.vs - v.vf * n; check(drop > 0, 'Supply voltage must exceed the total LED forward voltage')
      const r = drop / I, std = nextE12(r)
      return [row('Resistor', si(r, 'Ω'), { primary: true }), row('Next standard value (E12)', si(std, 'Ω')), row('Resistor power', si(drop * (drop / std), 'W')), row('Actual current with standard', si(drop / std, 'A'))]
    },
  },
  {
    id: 'projectile', title: 'Projectile motion', group: G, keywords: 'projectile motion launch angle range max height time of flight trajectory',
    desc: 'No air resistance.',
    fields: [F.num('v0', 'Launch speed (m/s)', 20), F.num('ang', 'Launch angle (°)', 45), F.num('h0', 'Launch height (m)', 0), F.num('g', 'Gravity (m/s²)', SG)],
    run(v) {
      req(v.v0, v.ang); const g = given(v.g) ? v.g : SG, h0 = given(v.h0) ? v.h0 : 0
      const vx = v.v0 * Math.cos(deg(v.ang)), vy = v.v0 * Math.sin(deg(v.ang))
      const t = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g
      return [row('Range', fmt(vx * t) + ' m', { primary: true }), row('Time of flight', fmt(t) + ' s'), row('Max height', fmt(h0 + (vy * vy) / (2 * g)) + ' m'), row('Impact speed', fmt(Math.hypot(vx, vy - g * t)) + ' m/s')]
    },
  },
  {
    id: 'pendulum', title: 'Pendulum period', group: G, keywords: 'pendulum period length frequency simple harmonic motion',
    desc: 'T = 2π √(L/g) for small swings.',
    fields: [F.num('L', 'Length (m)', 1), F.num('g', 'Gravity (m/s²)', SG)],
    run(v) { req(v.L); const g = given(v.g) ? v.g : SG, T = 2 * Math.PI * Math.sqrt(v.L / g); return [row('Period', fmt(T) + ' s', { primary: true }), row('Frequency', fmt(1 / T) + ' Hz')] },
  },
  {
    id: 'gravity', title: 'Gravitational force', group: G, keywords: 'gravity universal gravitation newton force between masses',
    desc: 'F = G·m₁·m₂ / r²',
    fields: [F.num('m1', 'Mass 1 (kg)', 5.972e24), F.num('m2', 'Mass 2 (kg)', 70), F.num('r', 'Distance between centres (m)', 6.371e6)],
    run(v) {
      req(v.m1, v.m2, v.r); check(v.r > 0, 'Distance must be positive')
      const G0 = 6.6743e-11, F0 = (G0 * v.m1 * v.m2) / (v.r * v.r)
      return [row('Force', fmt(F0) + ' N', { primary: true }), row('Acceleration of mass 2', fmt(F0 / v.m2) + ' m/s²'), row('Escape velocity from mass 1', fmt(Math.sqrt((2 * G0 * v.m1) / v.r)) + ' m/s')]
    },
  },
  {
    id: 'ph', title: 'pH calculator', group: G, keywords: 'ph poh hydrogen ion concentration acid base chemistry',
    desc: 'Convert between pH, pOH and ion concentrations (25 °C).',
    fields: [F.sel('mode', 'I know', [['ph', 'pH'], ['h', '[H⁺] (mol/L)'], ['oh', '[OH⁻] (mol/L)']]), F.num('x', 'Value', 7.4)],
    run(v) {
      req(v.x)
      let ph
      if (v.mode === 'ph') ph = v.x; else { check(v.x > 0, 'Concentration must be positive'); ph = v.mode === 'h' ? -Math.log10(v.x) : 14 + Math.log10(v.x) }
      return [row('pH', fmt(ph, { digits: 6 }), { primary: true }), row('pOH', fmt(14 - ph, { digits: 6 })), row('[H⁺]', fmt(10 ** -ph) + ' mol/L'), row('[OH⁻]', fmt(10 ** -(14 - ph)) + ' mol/L'), row('Nature', ph < 7 ? 'Acidic' : ph > 7 ? 'Basic (alkaline)' : 'Neutral')]
    },
  },
  {
    id: 'snell', title: "Snell's law (refraction)", group: G, keywords: 'snell law refraction refractive index angle critical angle optics light',
    desc: 'n₁ sin θ₁ = n₂ sin θ₂',
    fields: [F.num('n1', 'n₁ (from)', 1.0003), F.num('a1', 'Angle of incidence θ₁ (°)', 30), F.num('n2', 'n₂ (into)', 1.333)],
    run(v) {
      req(v.n1, v.a1, v.n2)
      const s = (v.n1 * Math.sin(deg(v.a1))) / v.n2
      const out = [row('Refraction angle θ₂', Math.abs(s) > 1 ? 'Total internal reflection' : fmt((Math.asin(s) * 180) / Math.PI) + '°', { primary: true })]
      if (v.n1 > v.n2) out.push(row('Critical angle', fmt((Math.asin(v.n2 / v.n1) * 180) / Math.PI) + '°'))
      return out
    },
  },
  {
    id: 'speed-distance-time', title: 'Speed, distance & time', group: G, keywords: 'speed distance time travel how long how far how fast',
    desc: 'Fill in any two (consistent units, e.g. miles and hours).',
    fields: [F.num('d', 'Distance', 120), F.num('s', 'Speed', 60), F.num('t', 'Time', '')],
    run(v) {
      const k = known(v, ['d', 's', 't']); check(k.length === 2, 'Fill in exactly two values')
      let { d, s, t } = v
      if (!given(d)) d = s * t; else if (!given(s)) s = d / t; else t = d / s
      return [row('Distance', d, { primary: !k.includes('d') }), row('Speed', s, { primary: !k.includes('s') }), row('Time', fmt(t) + (Number.isFinite(t) ? ' (' + Math.floor(t) + ' h ' + Math.round((t % 1) * 60) + ' min if hours)' : ''), { primary: !k.includes('t') })]
    },
  },
  {
    id: 'decibel', title: 'Decibels', group: G, keywords: 'decibel db ratio power voltage gain loss amplifier sound',
    desc: 'Convert ratios to decibels and back.',
    fields: [F.sel('mode', 'Convert', [['p', 'Power ratio → dB'], ['a', 'Voltage/amplitude ratio → dB'], ['db', 'dB → ratios']]), F.num('x', 'Value', 2)],
    run(v) {
      req(v.x)
      if (v.mode === 'db') return [row('Power ratio', 10 ** (v.x / 10), { primary: true }), row('Amplitude ratio', 10 ** (v.x / 20))]
      check(v.x > 0, 'Ratio must be positive')
      return [row('Decibels', fmt((v.mode === 'p' ? 10 : 20) * Math.log10(v.x)) + ' dB', { primary: true })]
    },
  },
]
