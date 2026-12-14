// YouNeeK Mega Calculator — UI (vanilla JS, no build step required)
import { evaluate } from './lib/parser.js'
import { fmt, clean, parseNum } from './lib/format.js'
import { progEval, toBase, groupBits, wrap } from './lib/programmer.js'
import { CATEGORIES, CATEGORY_MAP, convert, searchUnits } from './lib/units.js'
import { CALCULATORS, GROUPS, BY_ID, defaults, runCalc } from './calcs/index.js'

// ---------- tiny DOM helper ----------
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue
    if (k === 'class') el.className = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'html') el.innerHTML = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)))
  return el
}
const $ = (s) => document.querySelector(s)
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false))
const store = {
  get(k, d) { try { const v = localStorage.getItem('ymc:' + k); return v === null ? d : JSON.parse(v) } catch { return d } },
  set(k, v) { try { localStorage.setItem('ymc:' + k, JSON.stringify(v)) } catch { /* ignore */ } },
}

// ---------- navigation model ----------
const TOOLS = [
  { route: 'sci', title: 'Scientific calculator', icon: '🧮', keywords: 'scientific standard basic trig log factorial memory history' },
  { route: 'prog', title: 'Programmer calculator', icon: '💻', keywords: 'programmer binary hex octal bitwise and or xor shift' },
  { route: 'convert/temperature', title: 'Unit converter', icon: '🔁', keywords: 'unit converter conversion' },
]
const GROUP_ICONS = { Math: '➗', Everyday: '🛒', Finance: '💰', Health: '❤️', 'Science & Engineering': '🔬', 'Fun & Misc': '🎲' }
const NAV = [
  { group: 'Tools', items: TOOLS.map((t) => ({ ...t })) },
  ...GROUPS.map((g) => ({ group: g, items: CALCULATORS.filter((c) => c.group === g).map((c) => ({ route: 'c/' + c.id, title: c.title, keywords: c.keywords + ' ' + c.desc })) })),
  { group: 'Unit converters', items: CATEGORIES.map((c) => ({ route: 'convert/' + c.id, title: c.name, icon: c.icon, keywords: c.units.map((u) => u.name + ' ' + u.id + ' ' + (u.aliases || []).join(' ')).join(' ') })) },
]
const TOTAL_UNITS = CATEGORIES.reduce((a, c) => a + c.units.length, 0)

function renderNav(filter = '') {
  const q = filter.trim().toLowerCase()
  const nav = $('#nav')
  nav.replaceChildren()
  const cur = location.hash.slice(2)
  let shown = 0
  for (const sec of NAV) {
    const items = q ? sec.items.filter((i) => (i.title + ' ' + i.keywords + ' ' + sec.group).toLowerCase().includes(q)) : sec.items
    if (!items.length) continue
    shown += items.length
    const open = q || sec.group === 'Tools' || items.some((i) => i.route === cur) || store.get('open:' + sec.group, sec.group !== 'Unit converters')
    const det = h('details', { class: 'nav-sec', open },
      h('summary', {}, h('span', {}, (GROUP_ICONS[sec.group] || (sec.group === 'Unit converters' ? '📏' : '🛠️')) + ' ' + sec.group), h('span', { class: 'count' }, items.length)),
      h('ul', {}, items.map((i) => h('li', {}, h('a', { href: '#/' + i.route, class: i.route === cur ? 'active' : '' }, i.icon && sec.group !== 'Tools' ? i.icon + ' ' : '', i.title)))))
    det.addEventListener('toggle', () => { if (!q) store.set('open:' + sec.group, det.open) })
    nav.append(det)
  }
  if (!shown) nav.append(h('p', { class: 'muted pad' }, 'Nothing matches “' + filter + '”.'))
}

// ---------- views ----------
function viewHome() {
  const card = (route, icon, title, sub) => h('a', { class: 'tile', href: '#/' + route }, h('span', { class: 'tile-icon' }, icon), h('span', { class: 'tile-title' }, title), sub ? h('span', { class: 'tile-sub' }, sub) : null)
  return h('div', { class: 'home' },
    h('section', { class: 'hero' },
      h('h1', {}, 'The YouNeeK Mega Calculator'),
      h('p', {}, 'Every calculator you need, in one fast, private page. ', h('strong', {}, String(CALCULATORS.length + 2)), ' calculators, ', h('strong', {}, String(CATEGORIES.length)), ' unit categories and ', h('strong', {}, String(TOTAL_UNITS)), ' units. Press ', h('kbd', {}, '/'), ' to search.'),
      h('div', { class: 'stats' }, [['Calculators', CALCULATORS.length + 2], ['Unit categories', CATEGORIES.length], ['Units', TOTAL_UNITS]].map(([l, n]) => h('div', { class: 'stat' }, h('b', {}, String(n)), h('span', {}, l))))),
    h('h2', {}, '🛠️ Tools'),
    h('div', { class: 'tiles' }, TOOLS.map((t) => card(t.route, t.icon, t.title))),
    GROUPS.map((g) => [h('h2', {}, GROUP_ICONS[g] + ' ' + g), h('div', { class: 'tiles' }, CALCULATORS.filter((c) => c.group === g).map((c) => card('c/' + c.id, '', c.title, c.desc)))]),
    h('h2', {}, '📏 Unit converters'),
    h('div', { class: 'tiles small' }, CATEGORIES.map((c) => card('convert/' + c.id, c.icon, c.name, c.units.length + ' units'))))
}

// ----- scientific -----
const sci = { angle: store.get('angle', 'deg'), mem: store.get('mem', 0), ans: store.get('ans', 0), history: store.get('history', []) }
function viewSci() {
  const input = h('input', { id: 'sci-input', class: 'sci-input', autocomplete: 'off', spellcheck: 'false', inputmode: 'text', 'aria-label': 'Expression', placeholder: '0' })
  input.value = store.get('expr', '')
  const preview = h('div', { class: 'sci-preview', 'aria-live': 'polite' })
  const memInd = h('span', { class: 'badge' })
  const hist = h('ol', { class: 'history' })
  const angleBtns = ['deg', 'rad', 'grad'].map((a) => h('button', { class: 'seg' + (sci.angle === a ? ' on' : ''), onclick: () => { sci.angle = a; store.set('angle', a); angleBtns.forEach((b) => b.classList.toggle('on', b.textContent.toLowerCase() === a)); update() } }, a.toUpperCase()))
  const ctx = () => ({ angle: sci.angle, vars: { ans: sci.ans, Ans: sci.ans, M: sci.mem } })
  function update() {
    store.set('expr', input.value)
    memInd.textContent = sci.mem !== 0 ? 'M = ' + fmt(sci.mem) : ''
    if (!input.value.trim()) { preview.textContent = ''; preview.className = 'sci-preview'; return }
    try { preview.textContent = '= ' + fmt(evaluate(input.value, ctx()), { digits: 12 }); preview.className = 'sci-preview' } catch (e) { preview.textContent = e.message; preview.className = 'sci-preview err' }
  }
  function renderHist() {
    hist.replaceChildren(...sci.history.slice().reverse().map((x) => h('li', {}, h('button', { class: 'hist-item', title: 'Use this expression', onclick: () => { input.value = x.expr; update(); input.focus() } }, h('span', { class: 'he' }, x.expr), h('span', { class: 'hr' }, '= ' + x.res)))))
    if (!sci.history.length) hist.append(h('li', { class: 'muted' }, 'No calculations yet'))
  }
  let fresh = false // true right after "=": typing a number/function starts over, an operator continues
  const continues = (t) => /^\s*([+\-*/^%!)×÷]|mod\b)/.test(t)
  function insert(text) {
    if (fresh) { fresh = false; if (!continues(text)) input.value = '' }
    const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? input.value.length
    input.value = input.value.slice(0, s) + text + input.value.slice(e)
    const pos = s + text.length
    input.setSelectionRange(pos, pos)
    update()
  }
  function current() { return evaluate(input.value, ctx()) }
  function equals() {
    if (!input.value.trim()) return
    try {
      const v = current()
      sci.ans = clean(v, 12); store.set('ans', sci.ans)
      sci.history.push({ expr: input.value, res: fmt(v, { digits: 12 }) })
      sci.history = sci.history.slice(-50); store.set('history', sci.history)
      input.value = String(clean(v, 12))
      renderHist(); update()
      fresh = true
      input.setSelectionRange(input.value.length, input.value.length)
    } catch (e) { preview.textContent = e.message; preview.className = 'sci-preview err shake' }
  }
  const mem = (op) => () => {
    try {
      if (op === 'MC') sci.mem = 0
      else if (op === 'MR') return insert(String(sci.mem))
      else { const v = input.value.trim() ? current() : sci.ans; sci.mem = op === 'MS' ? v : op === 'M+' ? sci.mem + v : sci.mem - v }
      sci.mem = clean(sci.mem, 12); store.set('mem', sci.mem); update()
    } catch (e) { preview.textContent = e.message; preview.className = 'sci-preview err' }
  }
  const B = (label, act, cls = '') => h('button', { class: 'key ' + cls, onclick: () => { typeof act === 'function' ? act() : insert(act); if (window.matchMedia('(pointer: fine)').matches) input.focus() } }, label)
  const keys = [
    B('MC', mem('MC'), 'fn'), B('MR', mem('MR'), 'fn'), B('M+', mem('M+'), 'fn'), B('M−', mem('M-'), 'fn'), B('MS', mem('MS'), 'fn'), B('⌫', () => { const s = input.selectionStart; if (s > 0 && s === input.selectionEnd) { input.setSelectionRange(s - 1, s) } insert('') }, 'fn'),
    B('sin', 'sin('), B('cos', 'cos('), B('tan', 'tan('), B('(', '('), B(')', ')'), B('AC', () => { input.value = ''; update() }, 'danger'),
    B('sin⁻¹', 'asin('), B('cos⁻¹', 'acos('), B('tan⁻¹', 'atan('), B('x²', '^2'), B('xʸ', '^'), B('√', 'sqrt('),
    B('sinh', 'sinh('), B('cosh', 'cosh('), B('tanh', 'tanh('), B('ln', 'ln('), B('log', 'log('), B('eˣ', 'exp('),
    B('n!', '!'), B('nPr', 'nPr('), B('nCr', 'nCr('), B('mod', ' mod '), B('|x|', 'abs('), B('1/x', '^(-1)'),
    B('7', '7', 'num'), B('8', '8', 'num'), B('9', '9', 'num'), B('÷', '/', 'op'), B('π', 'π'), B('e', 'e'),
    B('4', '4', 'num'), B('5', '5', 'num'), B('6', '6', 'num'), B('×', '*', 'op'), B('∛', 'cbrt('), B('%', '%'),
    B('1', '1', 'num'), B('2', '2', 'num'), B('3', '3', 'num'), B('−', '-', 'op'), B('EXP', 'e'), B(',', ','),
    B('0', '0', 'num'), B('.', '.', 'num'), B('±', () => { input.value = input.value.trim() ? '-(' + input.value + ')' : '-'; update() }, 'num'), B('+', '+', 'op'), B('Ans', 'ans'), B('=', equals, 'eq'),
  ]
  input.addEventListener('input', () => { fresh = false; update() })
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); equals() } else if (e.key === 'Escape') { input.value = ''; fresh = false; update() } else if (fresh && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !continues(e.key)) { input.value = '' }
  })
  const view = h('div', { class: 'sci' },
    h('div', { class: 'calc-head' }, h('h1', {}, '🧮 Scientific calculator'), h('p', { class: 'muted' }, 'Type or tap. Enter = evaluate, Esc = clear. Supports precedence, implicit multiplication (2π, 3(4+1)), functions like log(8, 2), root(27, 3), gcd(12, 18), and variables Ans and M.')),
    h('div', { class: 'sci-grid' },
      h('div', { class: 'card sci-main' },
        h('div', { class: 'sci-top' }, h('div', { class: 'segs' }, angleBtns), memInd),
        input, preview,
        h('div', { class: 'keypad' }, keys)),
      h('div', { class: 'card sci-side' }, h('div', { class: 'side-head' }, h('h3', {}, 'History'), h('button', { class: 'link', onclick: () => { sci.history = []; store.set('history', []); renderHist() } }, 'Clear')), hist)))
  renderHist(); update()
  setTimeout(() => input.focus(), 0)
  return view
}

// ----- programmer -----
const prog = store.get('prog', { base: 10, bits: 32, signed: true, expr: '' })
function viewProg() {
  const input = h('input', { class: 'sci-input mono', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Programmer expression', value: prog.expr })
  const err = h('div', { class: 'sci-preview' })
  const outs = { 16: h('output', { class: 'mono' }), 10: h('output', { class: 'mono' }), 8: h('output', { class: 'mono' }), 2: h('output', { class: 'mono' }) }
  const bitsGrid = h('div', { class: 'bits' })
  let value = 0n
  const save = () => { prog.expr = input.value; store.set('prog', prog) }
  function update() {
    save()
    try {
      value = input.value.trim() ? progEval(input.value, prog) : 0n
      err.textContent = ''; err.className = 'sci-preview'
    } catch (e) { err.textContent = e.message; err.className = 'sci-preview err' }
    for (const [b, o] of Object.entries(outs)) if (o.parentElement) o.parentElement.classList.toggle('cur', Number(b) === prog.base)
    outs[16].textContent = toBase(value, 16, prog.bits)
    outs[10].textContent = value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    outs[8].textContent = toBase(value, 8, prog.bits)
    outs[2].textContent = groupBits(toBase(value, 2, prog.bits))
    const u = wrap(value, prog.bits, false)
    bitsGrid.replaceChildren(...Array.from({ length: prog.bits }, (_, i) => {
      const bit = BigInt(prog.bits - 1 - i)
      const on = (u >> bit) & 1n
      return h('button', { class: 'bit' + (on ? ' on' : '') + ((prog.bits - 1 - i) % 4 === 3 && i ? ' gap' : ''), title: 'Bit ' + bit, onclick: () => { const nv = wrap(u ^ (1n << bit), prog.bits, prog.signed); input.value = toBase(nv < 0n ? nv : nv, prog.base, prog.bits); if (prog.base === 10) input.value = nv.toString(); update() } }, on ? '1' : '0')
    }))
    keys.forEach((k) => { const d = k.dataset.digit; if (d !== undefined) k.disabled = parseInt(d, 16) >= prog.base })
  }
  const insert = (t) => { input.value += t; update(); input.focus() }
  const K = (label, act, cls = '', digit) => { const b = h('button', { class: 'key ' + cls, onclick: () => (typeof act === 'function' ? act() : insert(act)) }, label); if (digit !== undefined) b.dataset.digit = digit; return b }
  const equals = () => { try { const v = progEval(input.value, prog); input.value = prog.base === 10 ? v.toString() : toBase(v, prog.base, prog.bits) } catch { /* shown */ } update() }
  const keys = [
    K('A', 'A', 'num', 'A'), K('AND', ' AND ', 'fn'), K('OR', ' OR ', 'fn'), K('XOR', ' XOR ', 'fn'), K('NOT', 'NOT ', 'fn'), K('AC', () => { input.value = ''; update() }, 'danger'),
    K('B', 'B', 'num', 'B'), K('NAND', ' NAND ', 'fn'), K('NOR', ' NOR ', 'fn'), K('<<', ' << ', 'fn'), K('>>', ' >> ', 'fn'), K('⌫', () => { input.value = input.value.slice(0, -1); update() }, 'fn'),
    K('C', 'C', 'num', 'C'), K('7', '7', 'num', '7'), K('8', '8', 'num', '8'), K('9', '9', 'num', '9'), K('÷', ' / ', 'op'), K('mod', ' % ', 'op'),
    K('D', 'D', 'num', 'D'), K('4', '4', 'num', '4'), K('5', '5', 'num', '5'), K('6', '6', 'num', '6'), K('×', ' * ', 'op'), K('(', '('),
    K('E', 'E', 'num', 'E'), K('1', '1', 'num', '1'), K('2', '2', 'num', '2'), K('3', '3', 'num', '3'), K('−', ' - ', 'op'), K(')', ')'),
    K('F', 'F', 'num', 'F'), K('±', () => { input.value = '-(' + input.value + ')'; update() }, 'num'), K('0', '0', 'num', '0'), K('~', '~', 'num'), K('+', ' + ', 'op'), K('=', equals, 'eq'),
  ]
  const baseBtns = [[16, 'HEX'], [10, 'DEC'], [8, 'OCT'], [2, 'BIN']].map(([b, l]) => h('button', { class: 'seg' + (prog.base === b ? ' on' : ''), onclick: () => {
    // convert the current value into the new base
    const v = value
    prog.base = b
    baseBtns.forEach((x) => x.classList.toggle('on', x.dataset.base === String(b)))
    input.value = v === 0n && !input.value ? '' : b === 10 ? v.toString() : toBase(v, b, prog.bits)
    update()
  }, 'data-base': b }, l))
  const bitSel = h('select', { 'aria-label': 'Word size', onchange: (e) => { prog.bits = +e.target.value; update() } }, [8, 16, 32, 64].map((b) => h('option', { value: b, selected: prog.bits === b }, b + '-bit')))
  const signSel = h('select', { 'aria-label': 'Signedness', onchange: (e) => { prog.signed = e.target.value === 's'; update() } }, h('option', { value: 's', selected: prog.signed }, 'Signed'), h('option', { value: 'u', selected: !prog.signed }, 'Unsigned'))
  input.addEventListener('input', update)
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); equals() } if (e.key === 'Escape') { input.value = ''; update() } })
  const outRow = (b, l) => h('div', { class: 'pout' + (prog.base === b ? ' cur' : '') }, h('span', {}, l), outs[b])
  const view = h('div', {},
    h('div', { class: 'calc-head' }, h('h1', {}, '💻 Programmer calculator'), h('p', { class: 'muted' }, 'Integer math in HEX/DEC/OCT/BIN with two’s complement. Operators: + − × ÷ mod AND OR XOR NOT NAND NOR << >> ~. Click bits to flip them.')),
    h('div', { class: 'card' },
      h('div', { class: 'sci-top' }, h('div', { class: 'segs' }, baseBtns), h('div', { class: 'row-gap' }, bitSel, signSel)),
      input, err,
      h('div', { class: 'pouts' }, outRow(16, 'HEX'), outRow(10, 'DEC'), outRow(8, 'OCT'), outRow(2, 'BIN')),
      bitsGrid,
      h('div', { class: 'keypad' }, keys)))
  update()
  setTimeout(() => input.focus(), 0)
  return view
}

// ----- unit converter -----
function viewConvert(catId) {
  const cat = CATEGORY_MAP[catId] || CATEGORIES[0]
  const st = store.get('conv:' + cat.id, { from: cat.units[0].id, to: cat.units[Math.min(1, cat.units.length - 1)].id, value: '1' })
  if (!cat.units.some((u) => u.id === st.from)) st.from = cat.units[0].id
  if (!cat.units.some((u) => u.id === st.to)) st.to = cat.units[1].id
  const opts = (sel) => cat.units.map((u) => h('option', { value: u.id, selected: u.id === sel }, u.name))
  const val = h('input', { class: 'big-input', inputmode: 'decimal', value: st.value, 'aria-label': 'Value' })
  const from = h('select', { 'aria-label': 'From unit' }, opts(st.from))
  const to = h('select', { 'aria-label': 'To unit' }, opts(st.to))
  const result = h('div', { class: 'conv-result' })
  const table = h('table', { class: 'tbl' })
  function update() {
    st.from = from.value; st.to = to.value; st.value = val.value
    store.set('conv:' + cat.id, st)
    let x = parseNum(val.value)
    if (Number.isNaN(x)) { try { x = evaluate(val.value) } catch { x = NaN } }
    const fromU = cat.units.find((u) => u.id === st.from)
    if (!Number.isFinite(x)) { result.textContent = 'Enter a number'; table.replaceChildren(); return }
    const out = convert(x, cat, st.from, st.to)
    result.replaceChildren(h('span', { class: 'muted' }, fmt(x) + ' ' + fromU.name + ' ='), h('b', {}, fmt(out, { digits: 12 })), h('span', {}, cat.units.find((u) => u.id === st.to).name))
    table.replaceChildren(h('thead', {}, h('tr', {}, h('th', {}, 'Unit'), h('th', {}, 'Value'))), h('tbody', {}, cat.units.map((u) => h('tr', { class: u.id === st.to ? 'hl' : '', onclick: () => { to.value = u.id; update() } }, h('td', {}, u.name), h('td', { class: 'mono' }, fmt(convert(x, cat, st.from, u.id), { digits: 12 }))))))
  }
  const swap = h('button', { class: 'btn icon', title: 'Swap units', 'aria-label': 'Swap units', onclick: () => { const a = from.value; from.value = to.value; to.value = a; update() } }, '⇄')
  const catSel = h('select', { 'aria-label': 'Category', onchange: (e) => { location.hash = '#/convert/' + e.target.value } }, CATEGORIES.map((c) => h('option', { value: c.id, selected: c.id === cat.id }, c.icon + ' ' + c.name)))
  const search = h('input', { type: 'search', placeholder: 'Search any unit… (e.g. psi, kelvin, mpg)', 'aria-label': 'Search units' })
  const hits = h('div', { class: 'unit-hits' })
  search.addEventListener('input', () => {
    const r = searchUnits(search.value).slice(0, 30)
    hits.replaceChildren(...r.map(({ category, unit }) => h('button', { class: 'chip', onclick: () => { const s = store.get('conv:' + category.id, {}); store.set('conv:' + category.id, { value: s.value || '1', from: unit.id, to: s.to && s.to !== unit.id ? s.to : category.units.find((u) => u.id !== unit.id).id }); location.hash = '#/convert/' + category.id; if (category.id === cat.id) render() } }, unit.name, h('small', {}, ' · ' + category.name))))
  })
  ;[val, from, to].forEach((el) => el.addEventListener('input', update))
  const view = h('div', {},
    h('div', { class: 'calc-head' }, h('h1', {}, cat.icon + ' ' + cat.name + ' converter'), h('p', { class: 'muted' }, cat.units.length + ' units · ' + CATEGORIES.length + ' categories · ' + TOTAL_UNITS + ' units in total. You can type math in the value box, e.g. 3*12.')),
    h('div', { class: 'card' },
      h('div', { class: 'conv-cats' }, catSel, search), hits,
      h('div', { class: 'conv-row' }, h('label', {}, 'Value', val), h('label', {}, 'From', from), swap, h('label', {}, 'To', to)),
      result),
    h('div', { class: 'card' }, h('h3', {}, 'All ' + cat.name.toLowerCase() + ' conversions'), table))
  update()
  return view
}

// ----- generic calculator -----
function viewCalc(id) {
  const calc = BY_ID[id]
  if (!calc) return h('div', { class: 'card' }, h('h1', {}, 'Not found'), h('p', {}, 'That calculator does not exist. ', h('a', { href: '#/' }, 'Go home')))
  const saved = store.get('calc:' + id, null)
  const vals = { ...defaults(calc), ...(saved || {}) }
  const out = h('div', { class: 'results', 'aria-live': 'polite' })
  const form = h('form', { class: 'fields' + (calc.cols ? ' cols-' + calc.cols : ''), onsubmit: (e) => e.preventDefault() })
  const wrappers = []
  for (const f of calc.fields) {
    let input
    if (f.type === 'select') input = h('select', { name: f.k }, f.options.map(([v, l]) => h('option', { value: v, selected: String(vals[f.k]) === String(v) }, l)))
    else if (f.type === 'textarea') { input = h('textarea', { name: f.k, rows: 4, spellcheck: 'false' }); input.value = vals[f.k] }
    else input = h('input', { name: f.k, type: f.type === 'number' ? 'text' : f.type, inputmode: f.type === 'number' ? 'decimal' : undefined, value: vals[f.k], autocomplete: 'off' })
    input.addEventListener('input', () => { vals[f.k] = input.value; update() })
    const w = h('label', { class: 'field' + (f.type === 'textarea' ? ' wide' : '') }, h('span', {}, f.label), input)
    wrappers.push([f, w])
    form.append(w)
  }
  function update() {
    for (const [f, w] of wrappers) w.hidden = f.show ? !f.show(vals) : false
    store.set('calc:' + id, vals)
    try {
      const r = runCalc(calc, vals)
      const rows = r.rows || []
      const prim = rows.filter((x) => x.primary)
      const rest = rows.filter((x) => !x.primary)
      fill(out,
        prim.length ? h('div', { class: 'primary' }, prim.map((x) => h('div', { class: 'pr' }, h('span', {}, x.label), h('b', { class: x.mono ? 'mono' : '' }, x.value)))) : null,
        rest.length ? h('dl', { class: 'rows' }, rest.map((x) => [h('dt', {}, x.label), h('dd', {}, x.value)])) : null,
        r.matrix ? h('table', { class: 'matrix' }, h('tbody', {}, r.matrix.map((rr) => h('tr', {}, rr.map((c) => h('td', {}, c)))))) : null,
        r.table ? h('details', { class: 'tbl-wrap', open: r.table.rows.length <= 40 }, h('summary', {}, r.table.title + ' (' + r.table.rows.length + ' rows)'), h('div', { class: 'scroll' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, r.table.columns.map((c) => h('th', {}, c)))), h('tbody', {}, r.table.rows.map((rr) => h('tr', {}, rr.map((c) => h('td', {}, String(c))))))))) : null)
    } catch (e) {
      out.replaceChildren(h('p', { class: 'err' }, e.message || 'Something went wrong'))
    }
  }
  const actions = h('div', { class: 'actions' },
    calc.random ? h('button', { class: 'btn primary', type: 'button', onclick: update }, '🎲 Again') : null,
    h('button', { class: 'btn', type: 'button', onclick: () => { store.set('calc:' + id, null); render() } }, 'Reset'))
  const view = h('div', {},
    h('div', { class: 'calc-head' }, h('div', { class: 'crumb' }, h('a', { href: '#/' }, 'Home'), ' / ', calc.group), h('h1', {}, calc.title), h('p', { class: 'muted' }, calc.desc)),
    h('div', { class: 'calc-grid' }, h('div', { class: 'card' }, form, actions), h('div', { class: 'card' }, h('h3', {}, 'Result'), out)))
  update()
  return view
}

// ---------- router ----------
function render() {
  const route = location.hash.replace(/^#\/?/, '')
  const [a, b] = route.split('/')
  let view
  if (!a) view = viewHome()
  else if (a === 'sci') view = viewSci()
  else if (a === 'prog') view = viewProg()
  else if (a === 'convert') view = viewConvert(b)
  else if (a === 'c') view = viewCalc(b)
  else view = viewHome()
  $('#view').replaceChildren(view)
  const t = view.querySelector('h1')
  document.title = (t && a ? t.textContent.replace(/^\W+\s/u, '') + ' · ' : '') + 'YouNeeK Mega Calculator'
  renderNav($('#search').value)
  document.body.classList.remove('nav-open')
  $('#view').scrollTop = 0
  window.scrollTo(0, 0)
}

// ---------- theme ----------
function applyTheme(t) {
  document.documentElement.dataset.theme = t
  $('#theme').textContent = t === 'dark' ? '☀️' : '🌙'
  $('#theme').setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode')
}

function init() {
  applyTheme(store.get('theme', window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'))
  $('#theme').addEventListener('click', () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; store.set('theme', t); applyTheme(t) })
  $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'))
  $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'))
  const search = $('#search')
  search.addEventListener('input', () => renderNav(search.value))
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = $('#nav a'); if (first) { location.hash = first.getAttribute('href'); search.blur() } }
    if (e.key === 'Escape') { search.value = ''; renderNav(''); search.blur() }
  })
  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || ''
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)
    if (e.key === '/' && !typing) { e.preventDefault(); document.body.classList.add('nav-open'); search.focus(); search.select() }
    // on the scientific view, typing anywhere goes to the expression box
    const sciInput = $('#sci-input')
    if (sciInput && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && /[0-9+\-*/^().,!%a-z]/i.test(e.key)) { sciInput.focus() }
  })
  window.addEventListener('hashchange', render)
  $('#count').textContent = CALCULATORS.length + 2 + ' calculators · ' + CATEGORIES.length + ' unit categories'
  render()
}
init()
