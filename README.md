# IDE-Based Tour Demo

Framework-agnostic JavaScript product tour & demo runtime that works in React, Angular, Vue, Svelte, and vanilla JS via thin adapters.

## Architecture

The core runtime is pure TypeScript/JavaScript with no framework dependencies. It uses only browser APIs (DOM, history, events, timers) and is CSS-framework independent.

### Core Principles

- **Framework-agnostic**: Core runtime has zero framework dependencies
- **CSS-independent**: Uses inline styles and CSS variables, no Tailwind/MUI/Chakra assumptions
- **Human-in-the-loop**: All captions must be explicitly approved (`approved: true`)
- **Deterministic**: Same tour config produces identical execution order and timing
- **Event-driven**: Typed event bus for all lifecycle events

## Project Structure

```
src/core/
├── TourEngine.ts      # Main orchestrator
├── Scheduler.ts       # Deterministic timing management
├── EventBus.ts        # Typed event system
├── Navigator.ts       # Framework-agnostic navigation
├── CaptionManager.ts  # Caption validation and sequencing
├── Highlighter.ts     # DOM element highlighting
├── types.ts           # TypeScript type definitions
└── index.ts           # Public API exports
```

## Installation

```bash
npm install
```

## Building

```bash
npm run build
```

## Type Checking

```bash
npm run type-check
```

## Audio Generation

Generate pre-recorded audio files for tour captions using open-source TTS tools:

```bash
npm run generate-audio [config-file]
```

Example:
```bash
npm run generate-audio demo/index.html
```

This generates WAV audio files for all captions and creates an audio map. The tour runtime automatically loads and plays these audio files in sync with captions, ensuring consistent audio quality in video recordings.

**Prerequisites:**
- Install `espeak-ng` (cross-platform) or use macOS built-in `say` command
- macOS: `brew install espeak-ng`
- Ubuntu/Debian: `sudo apt-get install espeak-ng`

See [AUDIO_GENERATION.md](./AUDIO_GENERATION.md) for detailed documentation.

## Core Components

### TourEngine

Main orchestrator that manages tour lifecycle:
- Validates tour configuration
- Enforces caption approval requirements
- Executes modules sequentially
- Supports `start()`, `pause()`, `resume()`, `stop()`

### EventBus

Typed event system supporting:
- `tour:init` - Tour initialization
- `tour:start` - Tour started
- `tour:pause` - Tour paused
- `tour:resume` - Tour resumed
- `tour:stop` - Tour stopped
- `tour:complete` - Tour completed
- `module:start` - Module started
- `module:complete` - Module completed
- `caption:show` - Caption displayed
- `caption:complete` - Caption completed
- `error` - Error occurred

### Scheduler

Manages deterministic timing:
- Ensures minimum caption durations
- Supports pause/resume
- Tracks elapsed and remaining time

### Navigator

Framework-agnostic navigation:
- Uses `history.pushState` for same-origin navigation
- Falls back to `location.href` for cross-origin
- Waits for route readiness via selector polling

### CaptionManager

Manages caption lifecycle:
- Validates captions (including approval requirement)
- Sequences captions per module
- Interfaces with Scheduler
- Emits caption lifecycle events

### Highlighter

DOM element highlighting:
- Elevates the target with scale, tilt, and drop shadow (layout unchanged)
- Auto-updates dim/arrow on scroll/resize
- Auto-cleanup on module change

## Usage Example

```typescript
import { TourEngine } from './src/core/index.js';

const tourConfig = {
  id: 'my-tour',
  name: 'My Product Tour',
  version: '1.0.0',
  modules: [
    {
      id: 'module-1',
      name: 'Introduction',
      captions: [
        {
          id: 'caption-1',
          text: 'Welcome to our product!',
          duration: 2000,
          approved: true,
          approvedBy: 'john@example.com',
          approvedAt: '2024-01-01T00:00:00Z'
        }
      ]
    }
  ]
};

const engine = new TourEngine();
engine.initialize(tourConfig);

// Subscribe to events
engine.getEventBus().on('tour:start', (payload) => {
  console.log('Tour started:', payload.tourId);
});

// Start the tour
await engine.start();
```

## UI theming & watermark (optional)

If you use the built-in overlay renderer (`TourUIRenderer`, enabled by default), you can customize it via `tourConfig.settings.ui`:

- **CSS variables**: Provide `cssVariables` to theme the caption/module overlays without any CSS framework dependency.
- **Watermark**: Enable a lightweight watermark (useful for “free tier” style demos or recordings).

```typescript
const tourConfig = {
  id: 'my-tour',
  name: 'My Product Tour',
  version: '1.0.0',
  settings: {
    ui: {
      cssVariables: {
        '--tour-caption-bg': 'rgba(17, 24, 39, 0.92)',
        '--tour-module-bg': 'rgba(37, 99, 235, 0.92)',
      },
      watermark: {
        enabled: true,
        text: 'Generated with IDE Tour Demo',
        position: 'bottom-right',
        opacity: 0.75,
      }
    }
  },
  modules: [
    // ...
  ]
};
```

## Type Definitions

All types are defined in `src/core/types.ts`:

- `TourConfig` - Complete tour configuration
- `TourModule` - Module containing captions
- `Caption` - Individual caption with approval requirement
- `TourState` - Tour lifecycle state
- `TourEventMap` - Typed event map

## Running the Demo

A complete demo is available in the `demo/` directory. To run it:

### Quick Start

```bash
# Option 1: Use the provided script (auto-detects available server)
./run-demo.sh

# Option 2: Use Python
python3 -m http.server 8000

# Option 3: Use Node.js http-server
npx http-server -p 8000
```

Then open `http://localhost:8000/demo/index.html` in your browser.

### Framework-Specific Demos

We also have demos for different frameworks in the `demos/` directory:

- **React**: `http://localhost:8000/demos/react-demo/index.html`
- **Vue**: `http://localhost:8000/demos/vue-demo/index.html`
- **Angular**: `http://localhost:8000/demos/angular-demo/index.html`
- **Svelte**: `http://localhost:8000/demos/svelte-demo/index.html`
- **Vanilla JS**: `http://localhost:8000/demos/vanilla-demo/index.html`

See [demos/README.md](./demos/README.md) for more details.

**Note:** The demo uses ES modules directly. Modern browsers (Chrome, Firefox, Safari, Edge) support this natively. Make sure you're running a local HTTP server (not opening the file directly) to avoid CORS issues.

## Framework Integration

**✅ Works with React, Angular, Vue, Svelte, and any JavaScript framework!**

The tour runtime is completely framework-agnostic because it:
- Uses only browser APIs (DOM, events, history)
- Operates on the actual rendered DOM, not framework abstractions
- Has zero framework dependencies

See [FRAMEWORK_INTEGRATION.md](./FRAMEWORK_INTEGRATION.md) for detailed integration examples and best practices.

### Quick Example (React)

```tsx
import { useEffect, useRef } from 'react';
import { TourEngine } from './src/core/index.js';

function MyComponent() {
  const engineRef = useRef<TourEngine | null>(null);

  useEffect(() => {
    const engine = new TourEngine();
    engineRef.current = engine;
    engine.initialize({
      id: 'my-tour',
      name: 'My Tour',
      version: '1.0.0',
      modules: [{
        id: 'module-1',
        name: 'Welcome',
        captions: [{
          id: 'caption-1',
          text: 'Welcome!',
          targetSelector: '#my-button',
          duration: 2000,
          approved: true
        }]
      }]
    });
    return () => engine.stop();
  }, []);

  return <button id="my-button">Click me</button>;
}
```

## Requirements

- TypeScript 5.0+ (for development)
- Modern browser with ES2020 and ES modules support
- Local HTTP server (for running the demo)

## License

MIT

