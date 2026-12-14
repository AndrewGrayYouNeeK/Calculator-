// Data-driven unit tables. Each linear unit is [id, name, factor-to-base, ...aliases].
// Non-linear units use { id, name, to(x) -> base, from(base) -> x }.
// To add a unit, append a row to its category; to add a category, append an entry.

const lin = (rows) => rows.map(([id, name, f, ...aliases]) => ({ id, name, to: (x) => x * f, from: (x) => x / f, factor: f, aliases }))

const IN = 0.0254, FT = 0.3048, YD = 0.9144, MI = 1609.344, NMI = 1852
const LB = 0.45359237, OZ = LB / 16
const GAL = 3.785411784e-3, IGAL = 4.54609e-3
const G0 = 9.80665
const LBF = LB * G0
const BTU = 1055.05585262
const PSI = LBF / (IN * IN)

export const CATEGORIES = [
  {
    id: 'temperature', name: 'Temperature', icon: '🌡️', base: 'K',
    units: [
      { id: 'C', name: 'Celsius (°C)', to: (x) => x + 273.15, from: (k) => k - 273.15, aliases: ['celsius', 'centigrade'] },
      { id: 'F', name: 'Fahrenheit (°F)', to: (x) => ((x + 459.67) * 5) / 9, from: (k) => (k * 9) / 5 - 459.67, aliases: ['fahrenheit'] },
      { id: 'K', name: 'Kelvin (K)', to: (x) => x, from: (k) => k, aliases: ['kelvin', 'kelvins'] },
      { id: 'R', name: 'Rankine (°R)', to: (x) => (x * 5) / 9, from: (k) => (k * 9) / 5, aliases: ['rankine'] },
      { id: 'Re', name: 'Réaumur (°Ré)', to: (x) => x * 1.25 + 273.15, from: (k) => (k - 273.15) * 0.8, aliases: ['reaumur'] },
      { id: 'De', name: 'Delisle (°De)', to: (x) => 373.15 - (x * 2) / 3, from: (k) => ((373.15 - k) * 3) / 2, aliases: ['delisle'] },
      { id: 'N', name: 'Newton (°N)', to: (x) => (x * 100) / 33 + 273.15, from: (k) => ((k - 273.15) * 33) / 100, aliases: ['newton scale'] },
      { id: 'Ro', name: 'Rømer (°Rø)', to: (x) => ((x - 7.5) * 40) / 21 + 273.15, from: (k) => ((k - 273.15) * 21) / 40 + 7.5, aliases: ['romer'] },
    ],
  },
  {
    id: 'pressure', name: 'Pressure', icon: '🎈', base: 'Pa',
    units: lin([
      ['Pa', 'Pascal (Pa)', 1, 'pascal', 'n/m2'], ['hPa', 'Hectopascal (hPa)', 100], ['kPa', 'Kilopascal (kPa)', 1e3], ['MPa', 'Megapascal (MPa)', 1e6], ['GPa', 'Gigapascal (GPa)', 1e9],
      ['bar', 'Bar', 1e5], ['mbar', 'Millibar (mbar)', 100], ['atm', 'Standard atmosphere (atm)', 101325, 'atmosphere'], ['at', 'Technical atmosphere (at, kgf/cm²)', 98066.5],
      ['psi', 'Pound per square inch (psi)', PSI, 'lb/in2'], ['ksi', 'Kilopound per square inch (ksi)', PSI * 1000], ['psf', 'Pound per square foot (psf)', LBF / (FT * FT)],
      ['mmHg', 'Millimetre of mercury (mmHg)', 133.322387415], ['torr', 'Torr', 101325 / 760], ['inHg', 'Inch of mercury (inHg)', 3386.388640341],
      ['inH2O', 'Inch of water (inH₂O)', 249.08891], ['cmH2O', 'Centimetre of water (cmH₂O)', 98.0665], ['mH2O', 'Metre of water (mH₂O)', 9806.65], ['Ba', 'Barye (dyn/cm²)', 0.1],
    ]),
  },
  {
    id: 'length', name: 'Length / Distance', icon: '📏', base: 'm',
    units: lin([
      ['pm', 'Picometre (pm)', 1e-12], ['A', 'Ångström (Å)', 1e-10, 'angstrom'], ['nm', 'Nanometre (nm)', 1e-9], ['um', 'Micrometre (µm)', 1e-6, 'micron'], ['mm', 'Millimetre (mm)', 1e-3],
      ['cm', 'Centimetre (cm)', 0.01], ['dm', 'Decimetre (dm)', 0.1], ['m', 'Metre (m)', 1, 'meter'], ['km', 'Kilometre (km)', 1000, 'kilometer'],
      ['mil', 'Mil / thou', IN / 1000], ['in', 'Inch (in)', IN, 'inches'], ['ft', 'Foot (ft)', FT, 'feet'], ['yd', 'Yard (yd)', YD], ['mi', 'Mile (mi)', MI],
      ['nmi', 'Nautical mile (nmi)', NMI], ['hand', 'Hand', 0.1016], ['ftm', 'Fathom', 1.8288], ['ch', 'Chain', 20.1168], ['rd', 'Rod', 5.0292], ['fur', 'Furlong', 201.168],
      ['lea', 'League', 4828.032], ['ftUS', 'US survey foot', 1200 / 3937], ['au', 'Astronomical unit (au)', 149597870700], ['ly', 'Light-year (ly)', 9460730472580800], ['pc', 'Parsec (pc)', (648000 / Math.PI) * 149597870700],
    ]),
  },
  {
    id: 'area', name: 'Area', icon: '⬛', base: 'm²',
    units: lin([
      ['mm2', 'Square millimetre (mm²)', 1e-6], ['cm2', 'Square centimetre (cm²)', 1e-4], ['m2', 'Square metre (m²)', 1], ['a', 'Are (a)', 100], ['ha', 'Hectare (ha)', 1e4],
      ['km2', 'Square kilometre (km²)', 1e6], ['in2', 'Square inch (in²)', IN * IN], ['ft2', 'Square foot (ft²)', FT * FT], ['yd2', 'Square yard (yd²)', YD * YD],
      ['ac', 'Acre', 4046.8564224], ['mi2', 'Square mile (mi²)', MI * MI], ['sq', 'Roofing square (100 ft²)', 100 * FT * FT],
    ]),
  },
  {
    id: 'volume', name: 'Volume', icon: '🧊', base: 'm³',
    units: lin([
      ['mm3', 'Cubic millimetre (mm³)', 1e-9], ['mL', 'Millilitre (mL)', 1e-6, 'cc'], ['cm3', 'Cubic centimetre (cm³)', 1e-6], ['cL', 'Centilitre (cL)', 1e-5], ['dL', 'Decilitre (dL)', 1e-4],
      ['L', 'Litre (L)', 1e-3, 'liter'], ['m3', 'Cubic metre (m³)', 1], ['km3', 'Cubic kilometre (km³)', 1e9],
      ['in3', 'Cubic inch (in³)', IN ** 3], ['ft3', 'Cubic foot (ft³)', FT ** 3], ['yd3', 'Cubic yard (yd³)', YD ** 3],
      ['tsp', 'US teaspoon', GAL / 768], ['tbsp', 'US tablespoon', GAL / 256], ['floz', 'US fluid ounce', GAL / 128], ['cup', 'US cup', GAL / 16],
      ['pt', 'US pint', GAL / 8], ['qt', 'US quart', GAL / 4], ['gal', 'US gallon', GAL], ['ifloz', 'Imperial fluid ounce', IGAL / 160],
      ['ipt', 'Imperial pint', IGAL / 8], ['iqt', 'Imperial quart', IGAL / 4], ['igal', 'Imperial gallon', IGAL], ['bbl', 'Oil barrel (42 US gal)', GAL * 42],
      ['acft', 'Acre-foot', 4046.8564224 * FT],
    ]),
  },
  {
    id: 'mass', name: 'Mass / Weight', icon: '⚖️', base: 'kg',
    units: lin([
      ['ug', 'Microgram (µg)', 1e-9], ['mg', 'Milligram (mg)', 1e-6], ['g', 'Gram (g)', 1e-3], ['kg', 'Kilogram (kg)', 1], ['t', 'Metric tonne (t)', 1000],
      ['gr', 'Grain', 6.479891e-5], ['dr', 'Dram (avoirdupois)', OZ / 16], ['oz', 'Ounce (oz)', OZ], ['lb', 'Pound (lb)', LB, 'lbs'], ['st', 'Stone (st)', LB * 14],
      ['ston', 'US short ton', LB * 2000], ['lton', 'Long ton (UK)', LB * 2240], ['ct', 'Carat (ct)', 2e-4], ['ozt', 'Troy ounce', 0.0311034768], ['lbt', 'Troy pound', 0.3732417216],
      ['slug', 'Slug', 14.593902937206364], ['Da', 'Dalton (u)', 1.66053906660e-27],
    ]),
  },
  {
    id: 'speed', name: 'Speed', icon: '🏎️', base: 'm/s',
    units: lin([
      ['mps', 'Metre per second (m/s)', 1], ['kph', 'Kilometre per hour (km/h)', 1 / 3.6, 'kmh'], ['mph', 'Mile per hour (mph)', MI / 3600], ['kn', 'Knot (kn)', NMI / 3600],
      ['fps', 'Foot per second (ft/s)', FT], ['ips', 'Inch per second', IN], ['kps', 'Kilometre per second (km/s)', 1000], ['mach', 'Mach (sea level, 15 °C)', 340.29],
      ['c', 'Speed of light (c)', 299792458],
    ]),
  },
  {
    id: 'acceleration', name: 'Acceleration', icon: '🚀', base: 'm/s²',
    units: lin([['mps2', 'Metre per second² (m/s²)', 1], ['g0', 'Standard gravity (g)', G0], ['fps2', 'Foot per second² (ft/s²)', FT], ['Gal', 'Gal (cm/s²)', 0.01], ['kmhs', 'km/h per second', 1 / 3.6]]),
  },
  {
    id: 'time', name: 'Time', icon: '⏱️', base: 's',
    units: lin([
      ['ns', 'Nanosecond (ns)', 1e-9], ['us', 'Microsecond (µs)', 1e-6], ['ms', 'Millisecond (ms)', 1e-3], ['s', 'Second (s)', 1], ['min', 'Minute (min)', 60], ['h', 'Hour (h)', 3600],
      ['d', 'Day', 86400], ['wk', 'Week', 604800], ['fn', 'Fortnight', 1209600], ['mo', 'Month (average, 30.44 d)', 2629746], ['yr', 'Year (365.2425 d)', 31556952],
      ['dec', 'Decade', 315569520], ['cen', 'Century', 3155695200], ['mil', 'Millennium', 31556952000],
    ]),
  },
  {
    id: 'energy', name: 'Energy', icon: '⚡', base: 'J',
    units: lin([
      ['J', 'Joule (J)', 1], ['kJ', 'Kilojoule (kJ)', 1e3], ['MJ', 'Megajoule (MJ)', 1e6], ['GJ', 'Gigajoule (GJ)', 1e9], ['Wh', 'Watt-hour (Wh)', 3600], ['kWh', 'Kilowatt-hour (kWh)', 3.6e6],
      ['MWh', 'Megawatt-hour (MWh)', 3.6e9], ['cal', 'Calorie (cal)', 4.184], ['kcal', 'Kilocalorie / food Calorie', 4184], ['BTU', 'British thermal unit (BTU)', BTU],
      ['thm', 'Therm (US)', 105480400], ['eV', 'Electronvolt (eV)', 1.602176634e-19], ['erg', 'Erg', 1e-7], ['ftlbf', 'Foot-pound force (ft·lbf)', FT * LBF],
      ['tTNT', 'Ton of TNT', 4.184e9], ['quad', 'Quad', BTU * 1e15],
    ]),
  },
  {
    id: 'power', name: 'Power', icon: '💡', base: 'W',
    units: lin([
      ['mW', 'Milliwatt (mW)', 1e-3], ['W', 'Watt (W)', 1], ['kW', 'Kilowatt (kW)', 1e3], ['MW', 'Megawatt (MW)', 1e6], ['GW', 'Gigawatt (GW)', 1e9],
      ['hp', 'Horsepower (mechanical)', 745.6998715822702], ['PS', 'Metric horsepower (PS)', 735.49875], ['hpE', 'Electric horsepower', 746],
      ['BTUh', 'BTU per hour', BTU / 3600], ['ftlbfs', 'ft·lbf per second', FT * LBF], ['TR', 'Ton of refrigeration', 3516.8528420667], ['kcalh', 'kcal per hour', 4184 / 3600], ['ergs', 'Erg per second', 1e-7],
    ]),
  },
  {
    id: 'force', name: 'Force', icon: '💪', base: 'N',
    units: lin([['N', 'Newton (N)', 1], ['kN', 'Kilonewton (kN)', 1e3], ['MN', 'Meganewton (MN)', 1e6], ['dyn', 'Dyne', 1e-5], ['lbf', 'Pound-force (lbf)', LBF],
      ['ozf', 'Ounce-force', LBF / 16], ['kgf', 'Kilogram-force (kgf)', G0], ['tf', 'Tonne-force', G0 * 1000], ['kip', 'Kip', LBF * 1000], ['pdl', 'Poundal', LB * FT]]),
  },
  {
    id: 'torque', name: 'Torque', icon: '🔧', base: 'N·m',
    units: lin([['Nm', 'Newton-metre (N·m)', 1], ['kNm', 'Kilonewton-metre', 1e3], ['Ncm', 'Newton-centimetre', 0.01], ['lbfft', 'Pound-foot (lbf·ft)', LBF * FT],
      ['lbfin', 'Pound-inch (lbf·in)', LBF * IN], ['ozfin', 'Ounce-inch (ozf·in)', (LBF / 16) * IN], ['kgfm', 'Kilogram-force metre', G0], ['kgfcm', 'Kilogram-force centimetre', G0 / 100], ['dyncm', 'Dyne-centimetre', 1e-7]]),
  },
  {
    id: 'data', name: 'Data storage', icon: '💾', base: 'bit',
    units: lin([
      ['bit', 'Bit (b)', 1], ['nibble', 'Nibble', 4], ['B', 'Byte (B)', 8], ['kb', 'Kilobit (kb)', 1e3], ['Kib', 'Kibibit (Kib)', 1024], ['Mb', 'Megabit (Mb)', 1e6], ['Gb', 'Gigabit (Gb)', 1e9],
      ['kB', 'Kilobyte (kB)', 8e3], ['KiB', 'Kibibyte (KiB)', 8 * 1024], ['MB', 'Megabyte (MB)', 8e6], ['MiB', 'Mebibyte (MiB)', 8 * 1024 ** 2], ['GB', 'Gigabyte (GB)', 8e9],
      ['GiB', 'Gibibyte (GiB)', 8 * 1024 ** 3], ['TB', 'Terabyte (TB)', 8e12], ['TiB', 'Tebibyte (TiB)', 8 * 1024 ** 4], ['PB', 'Petabyte (PB)', 8e15], ['PiB', 'Pebibyte (PiB)', 8 * 1024 ** 5], ['EB', 'Exabyte (EB)', 8e18],
    ]),
  },
  {
    id: 'datarate', name: 'Data transfer rate', icon: '📶', base: 'bit/s',
    units: lin([
      ['bps', 'Bit per second (bps)', 1], ['kbps', 'Kilobit per second (kbps)', 1e3], ['Mbps', 'Megabit per second (Mbps)', 1e6], ['Gbps', 'Gigabit per second (Gbps)', 1e9], ['Tbps', 'Terabit per second (Tbps)', 1e12],
      ['Bps', 'Byte per second (B/s)', 8], ['kBps', 'Kilobyte per second (kB/s)', 8e3], ['MBps', 'Megabyte per second (MB/s)', 8e6], ['GBps', 'Gigabyte per second (GB/s)', 8e9],
      ['KiBps', 'Kibibyte per second (KiB/s)', 8 * 1024], ['MiBps', 'Mebibyte per second (MiB/s)', 8 * 1024 ** 2], ['GiBps', 'Gibibyte per second (GiB/s)', 8 * 1024 ** 3],
    ]),
  },
  {
    id: 'angle', name: 'Angle', icon: '📐', base: 'rad',
    units: lin([['deg', 'Degree (°)', Math.PI / 180], ['rad', 'Radian (rad)', 1], ['grad', 'Gradian (gon)', Math.PI / 200], ['arcmin', 'Arcminute (′)', Math.PI / 10800],
      ['arcsec', 'Arcsecond (″)', Math.PI / 648000], ['mrad', 'Milliradian (mrad)', 1e-3], ['mil', 'NATO mil', (2 * Math.PI) / 6400], ['turn', 'Turn / revolution', 2 * Math.PI]]),
  },
  {
    id: 'fuel', name: 'Fuel economy', icon: '⛽', base: 'km/L',
    units: [
      { id: 'kmL', name: 'Kilometres per litre (km/L)', to: (x) => x, from: (x) => x },
      { id: 'L100', name: 'Litres per 100 km (L/100 km)', to: (x) => 100 / x, from: (x) => 100 / x },
      { id: 'mpg', name: 'Miles per US gallon (mpg)', to: (x) => (x * MI) / 1000 / (GAL * 1000), from: (x) => (x * GAL * 1000 * 1000) / MI },
      { id: 'mpgUK', name: 'Miles per imperial gallon (mpg UK)', to: (x) => (x * MI) / 1000 / (IGAL * 1000), from: (x) => (x * IGAL * 1000 * 1000) / MI },
      { id: 'gal100', name: 'US gallons per 100 miles', to: (x) => (100 * MI) / 1000 / (x * GAL * 1000), from: (x) => (100 * MI) / 1000 / (x * GAL * 1000) },
      { id: 'miL', name: 'Miles per litre', to: (x) => (x * MI) / 1000, from: (x) => (x * 1000) / MI },
    ],
  },
  {
    id: 'frequency', name: 'Frequency', icon: '〰️', base: 'Hz',
    units: lin([['Hz', 'Hertz (Hz)', 1], ['kHz', 'Kilohertz (kHz)', 1e3], ['MHz', 'Megahertz (MHz)', 1e6], ['GHz', 'Gigahertz (GHz)', 1e9], ['THz', 'Terahertz (THz)', 1e12],
      ['rpm', 'Revolutions per minute (rpm)', 1 / 60], ['bpm', 'Beats per minute (bpm)', 1 / 60], ['rads', 'Radian per second (rad/s)', 1 / (2 * Math.PI)], ['degs', 'Degree per second', 1 / 360]]),
  },
  {
    id: 'density', name: 'Density', icon: '🧱', base: 'kg/m³',
    units: lin([['kgm3', 'Kilogram per m³', 1], ['gcm3', 'Gram per cm³ (g/cm³)', 1000], ['gmL', 'Gram per mL', 1000], ['kgL', 'Kilogram per litre', 1000], ['gL', 'Gram per litre', 1],
      ['mgL', 'Milligram per litre', 1e-3], ['lbft3', 'Pound per ft³', LB / FT ** 3], ['lbin3', 'Pound per in³', LB / IN ** 3], ['lbgal', 'Pound per US gallon', LB / GAL],
      ['ozin3', 'Ounce per in³', OZ / IN ** 3], ['slugft3', 'Slug per ft³', 14.593902937206364 / FT ** 3]]),
  },
  {
    id: 'flow', name: 'Flow rate', icon: '🚰', base: 'm³/s',
    units: lin([['m3s', 'Cubic metre per second', 1], ['m3h', 'Cubic metre per hour', 1 / 3600], ['Ls', 'Litre per second', 1e-3], ['Lmin', 'Litre per minute', 1e-3 / 60],
      ['Lh', 'Litre per hour', 1e-3 / 3600], ['mLmin', 'Millilitre per minute', 1e-6 / 60], ['gpm', 'US gallon per minute (GPM)', GAL / 60], ['gph', 'US gallon per hour', GAL / 3600],
      ['igpm', 'Imperial gallon per minute', IGAL / 60], ['cfs', 'Cubic foot per second', FT ** 3], ['cfm', 'Cubic foot per minute (CFM)', FT ** 3 / 60], ['bpd', 'Barrel per day', (GAL * 42) / 86400]]),
  },
  {
    id: 'illuminance', name: 'Illuminance', icon: '🔆', base: 'lx',
    units: lin([['lx', 'Lux (lx)', 1], ['klx', 'Kilolux', 1000], ['fc', 'Foot-candle (fc)', 1 / (FT * FT)], ['ph', 'Phot', 1e4], ['nox', 'Nox', 1e-3]]),
  },
  {
    id: 'absorbed', name: 'Radiation – absorbed dose', icon: '☢️', base: 'Gy',
    units: lin([['Gy', 'Gray (Gy)', 1], ['mGy', 'Milligray (mGy)', 1e-3], ['uGy', 'Microgray (µGy)', 1e-6], ['rad', 'Rad', 0.01], ['mrad', 'Millirad', 1e-5], ['Jkg', 'Joule per kilogram', 1]]),
  },
  {
    id: 'equivalent', name: 'Radiation – equivalent dose', icon: '☢️', base: 'Sv',
    units: lin([['Sv', 'Sievert (Sv)', 1], ['mSv', 'Millisievert (mSv)', 1e-3], ['uSv', 'Microsievert (µSv)', 1e-6], ['rem', 'Rem', 0.01], ['mrem', 'Millirem', 1e-5]]),
  },
  {
    id: 'activity', name: 'Radioactivity', icon: '☢️', base: 'Bq',
    units: lin([['Bq', 'Becquerel (Bq)', 1], ['kBq', 'Kilobecquerel', 1e3], ['MBq', 'Megabecquerel', 1e6], ['GBq', 'Gigabecquerel', 1e9], ['Ci', 'Curie (Ci)', 3.7e10],
      ['mCi', 'Millicurie', 3.7e7], ['uCi', 'Microcurie', 3.7e4], ['dpm', 'Disintegrations per minute', 1 / 60], ['Rd', 'Rutherford', 1e6]]),
  },
  {
    id: 'exposure', name: 'Radiation – exposure', icon: '☢️', base: 'C/kg',
    units: lin([['Ckg', 'Coulomb per kilogram', 1], ['mCkg', 'Millicoulomb per kilogram', 1e-3], ['R', 'Roentgen (R)', 2.58e-4], ['mR', 'Milliroentgen', 2.58e-7]]),
  },
  {
    id: 'current', name: 'Electric current', icon: '🔌', base: 'A',
    units: lin([['A', 'Ampere (A)', 1], ['mA', 'Milliampere (mA)', 1e-3], ['uA', 'Microampere (µA)', 1e-6], ['kA', 'Kiloampere (kA)', 1e3], ['abA', 'Abampere', 10], ['statA', 'Statampere', 3.335640951981521e-10]]),
  },
  {
    id: 'voltage', name: 'Voltage', icon: '🔋', base: 'V',
    units: lin([['V', 'Volt (V)', 1], ['uV', 'Microvolt (µV)', 1e-6], ['mV', 'Millivolt (mV)', 1e-3], ['kV', 'Kilovolt (kV)', 1e3], ['MV', 'Megavolt (MV)', 1e6], ['abV', 'Abvolt', 1e-8], ['statV', 'Statvolt', 299.792458]]),
  },
  {
    id: 'resistance', name: 'Electrical resistance', icon: 'Ω', base: 'Ω',
    units: lin([['mohm', 'Milliohm (mΩ)', 1e-3], ['ohm', 'Ohm (Ω)', 1], ['kohm', 'Kilohm (kΩ)', 1e3], ['Mohm', 'Megohm (MΩ)', 1e6], ['Gohm', 'Gigaohm (GΩ)', 1e9]]),
  },
  {
    id: 'capacitance', name: 'Capacitance', icon: '🔋', base: 'F',
    units: lin([['F', 'Farad (F)', 1], ['mF', 'Millifarad (mF)', 1e-3], ['uF', 'Microfarad (µF)', 1e-6], ['nF', 'Nanofarad (nF)', 1e-9], ['pF', 'Picofarad (pF)', 1e-12]]),
  },
  {
    id: 'inductance', name: 'Inductance', icon: '🌀', base: 'H',
    units: lin([['H', 'Henry (H)', 1], ['mH', 'Millihenry (mH)', 1e-3], ['uH', 'Microhenry (µH)', 1e-6], ['nH', 'Nanohenry (nH)', 1e-9]]),
  },
  {
    id: 'charge', name: 'Electric charge', icon: '⚡', base: 'C',
    units: lin([['C', 'Coulomb (C)', 1], ['mC', 'Millicoulomb', 1e-3], ['uC', 'Microcoulomb (µC)', 1e-6], ['nC', 'Nanocoulomb', 1e-9], ['Ah', 'Ampere-hour (Ah)', 3600],
      ['mAh', 'Milliampere-hour (mAh)', 3.6], ['e', 'Elementary charge (e)', 1.602176634e-19], ['statC', 'Statcoulomb', 3.335640951981521e-10], ['Fd', 'Faraday', 96485.33212]]),
  },
  {
    id: 'conductance', name: 'Electrical conductance', icon: '🔌', base: 'S',
    units: lin([['S', 'Siemens (S)', 1], ['mS', 'Millisiemens', 1e-3], ['uS', 'Microsiemens', 1e-6], ['mho', 'Mho', 1]]),
  },
  {
    id: 'magfield', name: 'Magnetic flux density', icon: '🧲', base: 'T',
    units: lin([['T', 'Tesla (T)', 1], ['mT', 'Millitesla', 1e-3], ['uT', 'Microtesla', 1e-6], ['nT', 'Nanotesla', 1e-9], ['G', 'Gauss (G)', 1e-4], ['mG', 'Milligauss', 1e-7]]),
  },
  {
    id: 'magflux', name: 'Magnetic flux', icon: '🧲', base: 'Wb',
    units: lin([['Wb', 'Weber (Wb)', 1], ['mWb', 'Milliweber', 1e-3], ['Mx', 'Maxwell (Mx)', 1e-8], ['Vs', 'Volt-second', 1]]),
  },
  {
    id: 'viscosity', name: 'Viscosity (dynamic)', icon: '🍯', base: 'Pa·s',
    units: lin([['Pas', 'Pascal-second (Pa·s)', 1], ['mPas', 'Millipascal-second', 1e-3], ['P', 'Poise (P)', 0.1], ['cP', 'Centipoise (cP)', 1e-3], ['lbfts', 'Pound per foot-second', LB / FT]]),
  },
  {
    id: 'kinvisc', name: 'Viscosity (kinematic)', icon: '🛢️', base: 'm²/s',
    units: lin([['m2s', 'Square metre per second', 1], ['St', 'Stokes (St)', 1e-4], ['cSt', 'Centistokes (cSt)', 1e-6], ['ft2s', 'Square foot per second', FT * FT]]),
  },
  {
    id: 'cooking', name: 'Cooking measures', icon: '🍳', base: 'mL',
    units: lin([['pinch', 'Pinch (1/16 tsp)', 4.92892159375 / 16], ['dash', 'Dash (1/8 tsp)', 4.92892159375 / 8], ['tsp', 'Teaspoon (US)', 4.92892159375], ['tbsp', 'Tablespoon (US)', 14.78676478125],
      ['floz', 'Fluid ounce (US)', 29.5735295625], ['cup', 'Cup (US)', 236.5882365], ['pt', 'Pint (US)', 473.176473], ['qt', 'Quart (US)', 946.352946], ['gal', 'Gallon (US)', 3785.411784],
      ['mL', 'Millilitre', 1], ['L', 'Litre', 1000], ['mtsp', 'Metric teaspoon', 5], ['mtbsp', 'Metric tablespoon', 15], ['mcup', 'Metric cup', 250],
      ['icup', 'Imperial cup', 284.130625], ['ifloz', 'Imperial fluid ounce', 28.4130625], ['stick', 'Stick of butter (volume)', 118.29411825]]),
  },
  {
    id: 'typography', name: 'Typography / screen', icon: '🔤', base: 'in',
    units: lin([['px', 'Pixel (CSS, 96 dpi)', 1 / 96], ['pt', 'Point (pt)', 1 / 72], ['pc', 'Pica', 1 / 6], ['in', 'Inch', 1], ['mm', 'Millimetre', 1 / 25.4], ['cm', 'Centimetre', 1 / 2.54], ['twip', 'Twip', 1 / 1440]]),
  },
  {
    id: 'numbers', name: 'Number prefixes', icon: '🔢', base: 'one',
    units: lin([['one', 'One', 1], ['dozen', 'Dozen', 12], ['gross', 'Gross', 144], ['hundred', 'Hundred', 100], ['thousand', 'Thousand', 1e3], ['lakh', 'Lakh', 1e5],
      ['million', 'Million', 1e6], ['crore', 'Crore', 1e7], ['billion', 'Billion', 1e9], ['trillion', 'Trillion', 1e12], ['percent', 'Percent', 0.01], ['permille', 'Per mille (‰)', 0.001], ['ppm', 'Parts per million', 1e-6]]),
  },
]

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))

export function findUnit(cat, id) {
  const c = typeof cat === 'string' ? CATEGORY_MAP[cat] : cat
  if (!c) throw new Error('Unknown category ' + cat)
  const u = c.units.find((x) => x.id === id)
  if (!u) throw new Error('Unknown unit ' + id + ' in ' + c.id)
  return u
}

/** Convert value from one unit to another inside a category. */
export function convert(value, cat, fromId, toId) {
  return findUnit(cat, toId).from(findUnit(cat, fromId).to(value))
}

/** Search units across categories: returns [{category, unit}] */
export function searchUnits(q) {
  q = q.trim().toLowerCase()
  if (!q) return []
  const out = []
  for (const c of CATEGORIES) for (const u of c.units) {
    const hay = [u.id, u.name, ...(u.aliases || []), c.name].join(' ').toLowerCase()
    if (hay.includes(q)) out.push({ category: c, unit: u })
  }
  return out
}
