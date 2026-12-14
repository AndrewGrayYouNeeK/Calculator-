import { test } from 'node:test'
import assert from 'node:assert/strict'
import { convert, CATEGORIES, searchUnits } from '../src/lib/units.js'

const close = (a, b, rel = 1e-9) => assert.ok(Math.abs(a - b) <= rel * Math.max(1, Math.abs(b)), a + ' should be ≈ ' + b)

test('temperature', () => {
  close(convert(0, 'temperature', 'C', 'K'), 273.15)
  close(convert(0, 'temperature', 'C', 'F'), 32)
  close(convert(100, 'temperature', 'C', 'F'), 212)
  close(convert(-40, 'temperature', 'F', 'C'), -40)
  close(convert(0, 'temperature', 'K', 'F'), -459.67)
  close(convert(491.67, 'temperature', 'R', 'C'), 0)
  close(convert(98.6, 'temperature', 'F', 'C'), 37)
  close(convert(80, 'temperature', 'Re', 'C'), 100)
  close(convert(300, 'temperature', 'K', 'C'), 26.85)
})

test('pressure', () => {
  close(convert(1, 'pressure', 'atm', 'Pa'), 101325)
  close(convert(1, 'pressure', 'atm', 'psi'), 14.6959488, 1e-8)
  close(convert(1, 'pressure', 'atm', 'mmHg'), 760, 1e-6)
  close(convert(1, 'pressure', 'atm', 'torr'), 760)
  close(convert(1, 'pressure', 'bar', 'kPa'), 100)
  close(convert(1, 'pressure', 'atm', 'inHg'), 29.9213, 1e-5)
  close(convert(1, 'pressure', 'psi', 'kPa'), 6.894757, 1e-6)
  close(convert(1, 'pressure', 'inH2O', 'Pa'), 249.08891)
  close(convert(1013.25, 'pressure', 'mbar', 'atm'), 1)
})

test('length, area, volume, mass', () => {
  close(convert(1, 'length', 'mi', 'km'), 1.609344)
  close(convert(1, 'length', 'in', 'cm'), 2.54)
  close(convert(1, 'length', 'nmi', 'm'), 1852)
  close(convert(1, 'length', 'ly', 'km'), 9460730472580.8)
  close(convert(1, 'area', 'ac', 'ft2'), 43560)
  close(convert(1, 'area', 'ha', 'ac'), 2.4710538147, 1e-9)
  close(convert(1, 'volume', 'gal', 'L'), 3.785411784)
  close(convert(1, 'volume', 'gal', 'floz'), 128)
  close(convert(1, 'volume', 'cup', 'tbsp'), 16)
  close(convert(1, 'volume', 'tbsp', 'tsp'), 3)
  close(convert(1, 'mass', 'lb', 'kg'), 0.45359237)
  close(convert(1, 'mass', 'kg', 'oz'), 35.27396195, 1e-9)
  close(convert(1, 'mass', 'st', 'lb'), 14)
})

test('speed, energy, power, force, torque', () => {
  close(convert(100, 'speed', 'kph', 'mph'), 62.13711922, 1e-9)
  close(convert(1, 'speed', 'kn', 'kph'), 1.852)
  close(convert(1, 'energy', 'kWh', 'J'), 3.6e6)
  close(convert(1, 'energy', 'kcal', 'kJ'), 4.184)
  close(convert(1, 'energy', 'BTU', 'J'), 1055.05585262)
  close(convert(1, 'power', 'hp', 'W'), 745.6998715822702)
  close(convert(1, 'force', 'lbf', 'N'), 4.4482216152605)
  close(convert(1, 'force', 'kgf', 'N'), 9.80665)
  close(convert(1, 'torque', 'lbfft', 'Nm'), 1.3558179483314, 1e-12)
})

test('data, time, angle, fuel economy, frequency, misc', () => {
  close(convert(1, 'data', 'GiB', 'MiB'), 1024)
  close(convert(1, 'data', 'GB', 'MB'), 1000)
  close(convert(1, 'data', 'B', 'bit'), 8)
  close(convert(100, 'datarate', 'Mbps', 'MBps'), 12.5)
  close(convert(1, 'time', 'd', 'h'), 24)
  close(convert(1, 'time', 'yr', 'd'), 365.2425)
  close(convert(180, 'angle', 'deg', 'rad'), Math.PI)
  close(convert(1, 'angle', 'turn', 'grad'), 400)
  close(convert(30, 'fuel', 'mpg', 'L100'), 7.84049, 1e-5)
  close(convert(10, 'fuel', 'L100', 'kmL'), 10)
  close(convert(1, 'fuel', 'mpg', 'mpgUK'), 1.20095, 1e-5)
  close(convert(60, 'frequency', 'rpm', 'Hz'), 1)
  close(convert(1, 'density', 'gcm3', 'kgm3'), 1000)
  close(convert(1, 'flow', 'gpm', 'Lmin'), 3.785411784)
  close(convert(1, 'illuminance', 'fc', 'lx'), 10.763910417, 1e-9)
  close(convert(1, 'equivalent', 'Sv', 'rem'), 100)
  close(convert(1, 'activity', 'Ci', 'Bq'), 3.7e10)
  close(convert(1, 'charge', 'Ah', 'C'), 3600)
  close(convert(1, 'cooking', 'cup', 'mL'), 236.5882365)
  close(convert(1, 'magfield', 'T', 'G'), 10000)
  close(convert(72, 'typography', 'pt', 'in'), 1)
})

test('every unit round-trips through its base', () => {
  for (const c of CATEGORIES) {
    assert.ok(c.units.length >= 2, c.id + ' has at least two units')
    const ids = new Set()
    for (const u of c.units) {
      assert.ok(!ids.has(u.id), 'duplicate unit id ' + c.id + '/' + u.id); ids.add(u.id)
      const x = 12.345
      close(u.from(u.to(x)), x, 1e-9)
    }
  }
  assert.ok(CATEGORIES.length >= 35)
})

test('unit search', () => {
  assert.ok(searchUnits('kelvin').some((r) => r.category.id === 'temperature' && r.unit.id === 'K'))
  assert.ok(searchUnits('psi').some((r) => r.category.id === 'pressure'))
  assert.equal(searchUnits('').length, 0)
})
