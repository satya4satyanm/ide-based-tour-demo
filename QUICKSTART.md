# Quick Start Guide

Get the Tour Runtime demo running in 3 steps!

## Step 1: Install Dependencies

```bash
npm install
```

This installs TypeScript as a dev dependency.

## Step 2: Build the Project

```bash
npm run build
```

This compiles all TypeScript files to JavaScript in the `dist/` directory.

## Step 3: Run the Demo

```bash
./run-demo.sh
```

Or manually:

```bash
python3 -m http.server 8000
```

Then open your browser to: **http://localhost:8000/demo/index.html**

## What You'll See

- A demo page with interactive elements
- Tour controls (Start, Pause, Resume, Stop)
- Real-time event logging
- Element highlighting as the tour progresses
- 4 tour modules demonstrating different features

## Troubleshooting

### "Cannot find module" errors
- Make sure you ran `npm run build` first
- Check that the `dist/` directory exists

### CORS errors
- Make sure you're using a local HTTP server (not opening the file directly)
- Use `./run-demo.sh` or one of the server options

### TypeScript not found
- Run `npm install` to install dependencies
- Or install TypeScript globally: `npm install -g typescript`

## Next Steps

- Explore the code in `src/core/` to understand the architecture
- Modify `demo/index.html` to create your own tour
- Check out `README.md` for detailed documentation

