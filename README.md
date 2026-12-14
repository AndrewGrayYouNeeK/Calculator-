# YouNeeK Mega Calculator

The biggest multi-calculator we could build: a **scientific calculator**, a **programmer calculator**, a **unit converter with 39 categories and 382 units**, and **109 more calculators** for math, everyday life, money, health, science and fun. It all lives in one fast, mobile-friendly page.

Everything runs in your browser. There are no accounts, no tracking and no runtime dependencies. It is plain HTML, CSS and ES-module JavaScript, so it can be served by any static host.

## Features

### Tools
- **Scientific calculator**: precedence and parentheses, implicit multiplication (`2π`, `3(4+1)`), trig, inverse trig and hyperbolic functions with DEG/RAD/GRAD, `ln`, `log`, `log(x, base)`, powers, roots (`sqrt`, `cbrt`, `root(x, n)`), factorial (including the gamma function for non-integers), `nPr`, `nCr`, `mod`, `gcd`, `lcm`, `abs`, constants (π, e, τ, φ), percent, memory (MC/MR/M+/M−/MS), `Ans`, and a saved history. The parser is a safe recursive-descent parser and **never uses `eval`**.
- **Programmer calculator**: HEX/DEC/OCT/BIN, 8/16/32/64-bit, signed (two's complement) or unsigned, AND/OR/XOR/NOT/NAND/NOR, shifts, and a clickable bit grid.
- **Unit converter**: 39 categories and 382 units, with unit search across every category and an "all conversions" table. Categories: temperature (C, F, K, Rankine, Réaumur, Delisle, Newton, Rømer), pressure (Pa, kPa, MPa, bar, mbar, atm, psi, mmHg, torr, inHg, inH₂O, and more), length, area, volume, mass, speed, acceleration, time, energy, power, force, torque, data storage, data transfer rate, angle, fuel economy, frequency, density, flow rate, illuminance, radiation (absorbed dose, equivalent dose, activity, exposure), electric current, voltage, resistance, capacitance, inductance, charge, conductance, magnetic flux density, magnetic flux, dynamic and kinematic viscosity, cooking measures, typography, and number prefixes. The units are defined in data tables in `src/lib/units.js`, so adding one takes a single line.

### Calculators (109)
- **Math (27)**: fractions, decimal ↔ fraction, statistics (mean, median, mode, σ, s, variance, quartiles), z-score, linear, quadratic and cubic solvers, 2×2 and 3×3 systems, matrices (×, +, −, det, inverse, transpose, trace, scalar), base conversion (2–36, any size), GCD/LCM, primes and factorization, permutations and combinations, logarithms, powers and roots, scientific notation, rounding and sig figs, percent error, Pythagorean theorem, a triangle solver, circles, areas, volumes, distance and slope, sequences, and proportions.
- **Everyday (14)**: percentages (7 variants), tip and bill splitting, discounts, sales tax, days between dates, adding or subtracting dates, age, time duration, h:m:s arithmetic, unit price, trip fuel cost, hourly ↔ salary, electricity cost, and day of year or ISO week.
- **Finance (18)**: loans with an amortization schedule, mortgages (tax, insurance, PMI, HOA, extra payments), auto loans, compound interest, simple interest, savings goals, ROI and CAGR, inflation, break-even, margin and markup, a currency formatter, credit card payoff, PV/FV, NPV and IRR, depreciation, APR ↔ APY, commission, and the rule of 72.
- **Health (13)**: BMI, BMR and TDEE, body fat (US Navy method), running pace with a race predictor, water intake, pregnancy due date, ideal weight, calories burned, heart rate zones, lean body mass, protein, waist-to-height ratio, and sleep cycles.
- **Science & Engineering (26)**: Ohm's law and power, resistor color codes (4, 5 and 6 bands), SUVAT kinematics, F = ma, kinetic and potential energy, work and power, momentum and impulse, the ideal gas law, density, half-life, wavelength and photon energy, dew point, heat index (NWS), wind chill (NWS), speed of sound, voltage dividers, series and parallel resistors, RC circuits and capacitors, LED resistors, projectile motion, pendulums, gravitation, pH, Snell's law, speed, distance and time, and decibels.
- **Fun & Misc (11)**: random numbers, a dice roller (`2d6+3`), a coin flipper, GPA, weighted grades, the final exam grade you need, Roman numerals, number to words, a password generator, lottery odds, and the birthday paradox.

### UI
- A searchable sidebar lists every calculator and converter. Press `/` to search and Enter to open the first match.
- Full keyboard support on the calculators, plus dark and light mode.
- Inputs are remembered between visits.
- Floating-point noise is hidden (0.1 + 0.2 shows as 0.3), and numbers get thousands separators.

## Run it

```bash
npm install
npm run dev        # Vite dev server
npm test           # unit tests (node --test, no extra dependencies)
npm run lint
npm run build      # static build into dist/
```

There is no build step needed to try it. The source is plain ES modules, so you can also serve the repo root with any static server, for example `python3 -m http.server`, and open http://localhost:8000.

## Deploy

- **Vercel**: `vercel.json` runs `npm run build` and publishes `dist`.
- **Cloudflare Pages / Workers static assets**: use the build command `npm run build` and the output directory `dist`.

## Project layout

```
index.html            app shell
src/main.js           UI: router, sidebar, scientific/programmer/converter views, generic calculator renderer
src/style.css         styles (dark + light themes, responsive)
src/lib/parser.js     safe expression parser/evaluator
src/lib/programmer.js BigInt programmer-mode evaluator
src/lib/units.js      data-driven unit tables
src/lib/math.js       stats, solvers, matrices, fractions, primes, bases, roman numerals…
src/lib/format.js     number formatting
src/calcs/*.js        calculator definitions (fields + pure run() function), grouped by category
tests/*.test.js       node:test unit tests
```

To add a calculator, add an object with `id`, `title`, `group`, `fields` and a pure `run(values)` function to one of the files in `src/calcs/`. It shows up in the sidebar and search automatically.

---

Made by [YouNeeK](https://youneek.xyz). Results are estimates. Double-check anything important, especially health and financial figures.
