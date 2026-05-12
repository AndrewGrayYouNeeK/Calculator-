# Savage Calculator

A full-featured React calculator with a bold UI, scientific operations, live expression parsing, reusable answer history, and Vercel-ready hosting.

## Features

- Scientific operations: `sin`, `cos`, `tan`, `sqrt`, powers, `log`, `ln`, factorial, percentage, `π`, and `e`
- Full expression parsing with safe evaluation via `mathjs`
- Keyboard-friendly input plus tap/click controls
- Live preview and recent calculation history with `Ans` reuse
- Static deployment configuration for Vercel

## Development

```bash
npm install
npm run dev
```

## Validation

```bash
npm run lint
npm run build
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the project into Vercel.
3. Vercel will use `npm run build` and publish the `dist` folder automatically.

You can also deploy from the CLI:

```bash
npm install -g vercel
vercel
```
