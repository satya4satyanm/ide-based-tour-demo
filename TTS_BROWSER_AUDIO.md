# TTS Browser Audio Implementation

## Current Implementation

The tour demo app now includes infrastructure to route TTS audio through Web Audio API for video recording. However, there's an important limitation:

## ⚠️ Web Speech API Limitation

**The Web Speech API (`SpeechSynthesis`) outputs directly to system audio and cannot be routed through Web Audio API's MediaStream.**

This is a browser API limitation - `SpeechSynthesis` doesn't provide access to its audio stream, so we cannot directly capture it as a MediaStream.

## Current Solution

The app now:

1. **Sets up audio capture infrastructure** - Creates Web Audio API context and MediaStream destination
2. **Automatically enables audio capture** - TTS manager is initialized with audio capture enabled
3. **Mixes TTS audio stream** - When available, TTS audio stream is mixed with video recording
4. **Falls back to system audio** - If TTS audio stream isn't available, relies on system audio capture

## How It Works

```javascript
// TTS Manager creates audio capture infrastructure
const ttsManager = new TextToSpeechManager(eventBus, true, true); // enableAudioCapture = true

// Get the audio stream (currently returns null due to Web Speech API limitation)
const ttsStream = ttsManager.getAudioStream();

// VideoRecorder mixes TTS stream with video recording
videoRecorder.setTTSAudioStream(ttsStream);
```

## Future Solutions

To truly route TTS through browser audio (Web Audio API), you would need:

### Option 1: Use a TTS Library with Web Audio API Support
- **Piper TTS** (via WebAssembly) - Can output to Web Audio API
- **Coqui TTS** - Neural TTS with Web Audio API support
- **Mimic3** - Open source TTS with Web Audio API support

### Option 2: Server-Side TTS
- Generate audio on server
- Stream to browser as audio file
- Play through Audio element (can be routed through Web Audio API)

### Option 3: Browser Extension
- Browser extension could intercept Web Speech API output
- Route through Web Audio API
- Requires browser extension installation

## Current Workaround

For now, the best approach is:

1. **Enable system audio capture** when recording
2. **Check "Share system audio"** when browser prompts
3. **TTS will be captured** via system audio

The infrastructure is in place for when a TTS library with Web Audio API support is integrated.

## Code Status

✅ **Infrastructure Ready**: Audio capture setup is complete
✅ **Integration Ready**: VideoRecorder can mix TTS audio streams
⚠️ **Web Speech API Limitation**: Cannot route Web Speech API through Web Audio API
✅ **Fallback Works**: System audio capture still works for TTS

## Next Steps

To fully implement browser audio TTS:

1. Integrate a TTS library that supports Web Audio API (e.g., Piper TTS)
2. Replace Web Speech API calls with the new library
3. Route audio through MediaStreamAudioDestinationNode
4. Mix with video recording

The current codebase is ready for this integration - just swap out the TTS implementation!

