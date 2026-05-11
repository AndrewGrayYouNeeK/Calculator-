import { useMemo, useState } from 'react'
import { evaluate } from 'mathjs/number'
import './App.css'

const buttonRows = [
  [
    { label: 'AC', action: 'clear', variant: 'utility' },
    { label: 'DEL', action: 'delete', variant: 'utility' },
    { label: '(', value: '(' },
    { label: ')', value: ')' },
    { label: '÷', value: '/' },
  ],
  [
    { label: 'sin', value: 'sin(' },
    { label: 'cos', value: 'cos(' },
    { label: 'tan', value: 'tan(' },
    { label: '√', value: 'sqrt(' },
    { label: '^', value: '^' },
  ],
  [
    { label: '7', value: '7' },
    { label: '8', value: '8' },
    { label: '9', value: '9' },
    { label: '×', value: '*' },
    { label: '%', value: '%' },
  ],
  [
    { label: '4', value: '4' },
    { label: '5', value: '5' },
    { label: '6', value: '6' },
    { label: '-', value: '-' },
    { label: 'log', value: 'log10(' },
  ],
  [
    { label: '1', value: '1' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '+', value: '+' },
    { label: 'ln', value: 'log(' },
  ],
  [
    { label: '0', value: '0' },
    { label: '.', value: '.' },
    { label: 'π', value: 'pi' },
    { label: 'e', value: 'e' },
    { label: '!', value: '!' },
  ],
  [
    { label: 'Ans', value: 'ans', variant: 'utility' },
    { label: '|x|', value: 'abs(' },
    { label: '=', action: 'calculate', variant: 'accent', span: 3 },
  ],
]

const presets = [
  { label: 'Trig combo', expression: 'sin(pi / 6) + cos(pi / 3)' },
  { label: 'Power chain', expression: 'sqrt(144) + 2^8' },
  { label: 'Percent mix', expression: '(250 * 18%) + 42' },
]

function formatValue(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return 'Undefined'
    }

    return Number.parseFloat(value.toPrecision(12)).toString()
  }

  return String(value)
}

function parseExpression(expression, ans) {
  if (!expression.trim()) {
    return { value: null, error: '' }
  }

  try {
    const value = evaluate(expression, { ans })
    return { value: formatValue(value), error: '' }
  } catch (error) {
    return {
      value: null,
      error: error instanceof Error ? error.message : 'Invalid expression',
    }
  }
}

function App() {
  const [expression, setExpression] = useState('')
  const [history, setHistory] = useState([])
  const [lastAnswer, setLastAnswer] = useState(0)

  const preview = useMemo(
    () => parseExpression(expression, lastAnswer),
    [expression, lastAnswer],
  )

  const handleInsert = (value) => {
    setExpression((current) => `${current}${value}`)
  }

  const handleCalculate = () => {
    if (!expression.trim() || preview.error || preview.value === null) {
      return
    }

    setHistory((current) => [
      { expression, result: preview.value },
      ...current.slice(0, 5),
    ])
    setExpression(preview.value)
    setLastAnswer(Number(preview.value) || 0)
  }

  const handleAction = (action) => {
    if (action === 'clear') {
      setExpression('')
      return
    }

    if (action === 'delete') {
      setExpression((current) => current.slice(0, -1))
      return
    }

    handleCalculate()
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <p className="eyebrow">Savage calculator</p>
        <h1>Technologically sharp math, ready for Vercel.</h1>
        <p className="hero-copy">
          This React calculator supports full expression parsing, scientific
          functions, keyboard entry, reusable answers, and one-click Vercel
          deployment.
        </p>

        <div className="preset-list" aria-label="Example expressions">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="preset-chip"
              onClick={() => setExpression(preset.expression)}
            >
              <span>{preset.label}</span>
              <code>{preset.expression}</code>
            </button>
          ))}
        </div>

        <div className="feature-grid">
          <article>
            <h2>Advanced operations</h2>
            <p>Trig, powers, roots, logs, factorials, percentages, π, e, and Ans.</p>
          </article>
          <article>
            <h2>Expression parsing</h2>
            <p>Type full expressions directly and preview the evaluated result instantly.</p>
          </article>
          <article>
            <h2>Deploy fast</h2>
            <p>Built with Vite and configured for static hosting on Vercel.</p>
          </article>
        </div>
      </section>

      <section className="calculator-card" aria-label="Scientific calculator">
        <label className="display-panel">
          <span className="display-label">Expression</span>
          <input
            aria-label="Calculator expression"
            className="display-input"
            inputMode="text"
            placeholder="Try: sqrt(81) + 5^2"
            value={expression}
            onChange={(event) => setExpression(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                handleCalculate()
              }
            }}
          />
        </label>

        <div className="result-panel" aria-live="polite">
          <div>
            <span className="result-label">Preview</span>
            <strong className="result-value">
              {preview.value ?? 'Waiting for input'}
            </strong>
          </div>
          <p className={`status-message ${preview.error ? 'error' : ''}`}>
            {preview.error || 'Expressions update live while you type.'}
          </p>
        </div>

        <div className="button-grid">
          {buttonRows.flat().map((button) => (
            <button
              key={`${button.label}-${button.value ?? button.action}`}
              type="button"
              className={`calc-button ${button.variant ?? ''}`}
              style={button.span ? { gridColumn: `span ${button.span}` } : undefined}
              onClick={() =>
                button.action ? handleAction(button.action) : handleInsert(button.value)
              }
            >
              {button.label}
            </button>
          ))}
        </div>

        <aside className="history-panel">
          <div className="history-header">
            <h2>Recent calculations</h2>
            <span>Ans = {formatValue(lastAnswer)}</span>
          </div>
          <ul>
            {history.length === 0 ? (
              <li className="history-empty">No calculations yet.</li>
            ) : (
              history.map((entry) => (
                <li key={`${entry.expression}-${entry.result}`}>
                  <button
                    type="button"
                    className="history-item"
                    onClick={() => setExpression(entry.expression)}
                  >
                    <span>{entry.expression}</span>
                    <strong>{entry.result}</strong>
                  </button>
                </li>
              ))
            )}
          </ul>
        </aside>
      </section>
    </main>
  )
}

export default App
