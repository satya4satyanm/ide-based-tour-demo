# Framework Demos

This directory contains simple, runnable demos for different JavaScript frameworks demonstrating the tour runtime in action.

## Available Demos

### 1. React Demo (`react-demo/`)
- Uses React 18 via CDN
- Demonstrates React hooks (useState, useEffect, useRef)
- Shows how the tour runtime works with React components

### 2. Vue Demo (`vue-demo/`)
- Uses Vue 3 via CDN
- Demonstrates Vue Composition API
- Shows how the tour runtime works with Vue components

### 3. Angular CDN Demo (`angular-demo/`)
- Attempts to use Angular via CDN (may not work due to CDN issues)
- Demonstrates Angular components and lifecycle hooks conceptually
- **⚠️ Important:** Angular via CDN is unreliable. The demo may fail to load Angular.
- **Recommended:** Use the Angular CLI demo below instead

### 3b. Angular CLI Demo (`angular-cli-demo/`) ⭐ **Recommended**
- Proper Angular application using Angular CLI
- No CDN dependencies - works reliably
- Demonstrates production-ready Angular integration
- **Setup:** See `angular-cli-demo/README.md` for setup instructions
- **Run:** `cd angular-cli-demo && npm install && ng serve`

### 4. Svelte Demo (`svelte-demo/`)
- Uses Svelte via CDN
- Demonstrates Svelte components and lifecycle
- Shows how the tour runtime works with Svelte

### 5. Vanilla JS Demo (`vanilla-demo/`)
- Pure JavaScript, no framework
- Demonstrates ES modules
- Shows the simplest possible integration

## Running the Demos

### Prerequisites

1. Build the tour runtime first:
   ```bash
   npm run build
   ```

2. Start a local HTTP server (required for ES modules):
   ```bash
   # Option 1: Use the provided script
   ./run-demo.sh

   # Option 2: Use Python
   python3 -m http.server 8000

   # Option 3: Use Node.js http-server
   npx http-server -p 8000
   ```

### Accessing the Demos

Once the server is running, open:

- **React Demo**: `http://localhost:8000/demos/react-demo/index.html`
- **Vue Demo**: `http://localhost:8000/demos/vue-demo/index.html`
- **Angular CDN Demo**: `http://localhost:8000/demos/angular-demo/index.html` (may not work)
- **Angular CLI Demo**: `cd angular-cli-demo && ng serve` then `http://localhost:4200` ⭐ **Recommended**
- **Svelte Demo**: `http://localhost:8000/demos/svelte-demo/index.html`
- **Vanilla JS Demo**: `http://localhost:8000/demos/vanilla-demo/index.html`

## What Each Demo Shows

All demos demonstrate:

1. ✅ **Tour Initialization** - Setting up the tour engine
2. ✅ **Element Highlighting** - Red borders around targeted elements
3. ✅ **Caption Display** - Captions shown at bottom middle
4. ✅ **Module Display** - Current module shown at top right
5. ✅ **UI Theming + Watermark** - Optional CSS-variable theming and “Generated with …” watermark via `settings.ui`
6. ✅ **Event Handling** - Listening to tour lifecycle events
7. ✅ **Framework Integration** - Works seamlessly with each framework
8. ✅ **Video Recording** - Screen recording with audio mixing (TTS, microphone, background music)
9. ✅ **Audio Mixing** - Tab audio captured directly, additional sources (mic, music) mixed via Web Audio API

## Key Differences

### React
- Uses React hooks for state management
- Components render to DOM, tour selects elements via CSS selectors
- Cleanup in useEffect return function

### Vue
- Uses Vue Composition API
- Reactive data binding
- Cleanup in beforeUnmount lifecycle hook

### Angular
- Uses Angular components and lifecycle hooks
- TypeScript decorators
- Cleanup in ngOnDestroy lifecycle hook

### Svelte
- Uses Svelte components and reactive statements
- Cleanup in onDestroy lifecycle function
- Minimal framework overhead

### Vanilla JS
- Pure JavaScript, no framework overhead
- Direct DOM manipulation
- Simple event listeners

## Common Patterns

All demos follow the same pattern:

1. **Import TourEngine**
   ```javascript
   import { TourEngine } from '../../dist/core/index.js';
   ```

2. **Initialize Tour**
   ```javascript
   const engine = new TourEngine();
   engine.initialize(tourConfig);
   ```

   Optional UI customization (theme + watermark):

   ```javascript
   const tourConfig = {
     // ...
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
     }
   };
   ```

3. **Listen to Events**
   ```javascript
   engine.getEventBus().on('tour:start', () => {
     // Handle tour start
   });
   ```

4. **Start Tour**
   ```javascript
   engine.start();
   ```

5. **Enable Video Recording (Optional)**
   ```javascript
   engine.setVideoRecordingEnabled(true, {
     videoFileName: 'my-tour',
     includeMicrophone: true, // Optional: include microphone audio
     backgroundMusicUrl: '/path/to/music.mp3', // Optional: add background music
     backgroundMusicVolume: 0.15 // Optional: subtle background music (15% volume)
   });
   ```

6. **Cleanup**
   ```javascript
   engine.stop();
   ```

## Audio Recording Features

All demos support advanced audio mixing capabilities:

### Audio Sources
- **TTS Audio**: Automatically captured via tab audio when recording
- **Microphone**: Optional microphone input (enable with `includeMicrophone: true`)
- **Background Music**: Optional subtle background music (provide `backgroundMusicUrl`)

### How It Works
1. When you enable video recording, select the **current Chrome tab** when prompted
2. Tab audio automatically captures TTS audio from SpeechSynthesis (used directly)
3. Additional sources (microphone, background music) are mixed using Web Audio API
4. All audio sources are combined in the final recording stream

### Example Configuration
```javascript
engine.setVideoRecordingEnabled(true, {
  videoFileName: 'my-tour',
  includeMicrophone: true,
  backgroundMusicUrl: '/path/to/subtle-music.mp3',
  backgroundMusicVolume: 0.15 // 15% volume for subtle background
});
```

## Notes

- All demos use CDN versions of frameworks for simplicity
- In production, you'd use proper build tools (Vite, Webpack, etc.)
- The tour runtime works the same way regardless of framework
- Selectors target the actual rendered DOM, not framework abstractions
- Tab audio is captured directly (includes TTS from SpeechSynthesis)
- Additional sources (microphone, background music) are mixed using Web Audio API for professional-quality audio merging

### Babel Standalone Warning (React Demo)

The React demo uses Babel Standalone for in-browser JSX transformation. You may see a warning:

> "You are using the in-browser Babel transformer. Be sure to precompile your scripts for production"

**This is expected and can be safely ignored for demos.** In production applications, you would:
- Use a build tool (Vite, Webpack, Create React App, etc.)
- Precompile JSX during build time
- Not use Babel Standalone

The warning doesn't affect functionality - it's just a reminder about production best practices.

## Troubleshooting

### "Cannot find module" errors
- Make sure you ran `npm run build` first
- Check that the server is running from the project root
- Verify the path to `dist/core/index.js` is correct

### Elements not highlighting
- Ensure elements have stable IDs or selectors
- Check browser console for selector warnings
- Verify elements exist when the tour starts

### Framework not loading
- Check browser console for CDN errors
- Ensure you have internet connection (CDN requires network)
- Try refreshing the page

