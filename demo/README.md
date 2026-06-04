# Demo Instructions

This demo showcases the Tour Runtime in action.

## Prerequisites

**Important:** You need to build the TypeScript files first before running the demo:

```bash
npm install
npm run build
```

This will compile the TypeScript files to JavaScript in the `dist/` directory.

## Running the Demo

### Option 1: Using the provided script (Recommended)

```bash
./run-demo.sh
```

### Option 2: Using Python HTTP Server

```bash
# Python 3
python3 -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

Then open your browser to: `http://localhost:8000/demo/index.html`

### Option 2: Using Node.js http-server

```bash
npx http-server -p 8000
```

Then open your browser to: `http://localhost:8000/demo/index.html`

### Option 3: Using PHP

```bash
php -S localhost:8000
```

Then open your browser to: `http://localhost:8000/demo/index.html`

## What to Expect

1. Click "Start Tour" to begin the demo tour
2. The tour will automatically progress through 4 modules:
   - Introduction
   - Buttons Module
   - Input Module
   - Conclusion
3. Elements will be highlighted as captions are shown
4. You can pause, resume, or stop the tour at any time
5. All events are logged in the event log panel

## Features Demonstrated

- ✅ Tour initialization and lifecycle management
- ✅ Caption sequencing and timing
- ✅ Element highlighting
- ✅ UI theming via CSS variables (`settings.ui.cssVariables`)
- ✅ Optional “free tier” watermark (`settings.ui.watermark`)
- ✅ Event-driven architecture
- ✅ Pause/resume functionality
- ✅ Human-approved captions enforcement

## Troubleshooting

If you see CORS errors or module import issues:

- Make sure you're running a local HTTP server (not opening the file directly)
- Check that your browser supports ES modules
- Verify that the TypeScript files are accessible
