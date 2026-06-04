# TTS Recording Solution - Current Status

## ⚠️ Critical Issue

**TTS audio from Web Speech API is NOT being recorded** because Web Speech API outputs directly to system audio, not to a MediaStream that can be captured by MediaRecorder.

## Why It's Not Working

The Web Speech API (`SpeechSynthesis`) has a fundamental limitation:
- It outputs audio directly to the system's audio output
- It does NOT provide access to its audio stream
- It cannot be routed through Web Audio API's MediaStream

## Current Workaround (System Audio Capture)

The ONLY way to record TTS audio with Web Speech API is:

1. **Enable system audio capture** when the browser prompts for screen sharing
2. **Check "Share system audio"** or "Share tab audio" in the browser dialog
3. **TTS will be captured** as part of the system audio stream

### Code Already Configured

The app is already configured to request system audio:

```javascript
engine.setVideoRecordingEnabled(true, {
  captureSystemAudio: true, // ✅ Already enabled
  videoFileName: 'tour-recording'
});
```

### User Action Required

**The user MUST enable "Share system audio" when prompted** - this is the only way to capture TTS with Web Speech API.

## Real Solution: Use a TTS Library with Web Audio API Support

To truly record TTS audio without requiring system audio capture, you need a TTS library that outputs to Web Audio API:

### Option 1: Piper TTS (Recommended)
- Open source, high quality
- Can run in browser via WebAssembly
- Outputs to Web Audio API MediaStream
- GitHub: https://github.com/rhasspy/piper

### Option 2: Coqui TTS
- Neural TTS with Web Audio API support
- High quality voices
- Can output to MediaStream

### Option 3: Server-Side TTS
- Generate audio on server (e.g., using Google Cloud TTS, AWS Polly)
- Stream audio file to browser
- Play through Audio element (can be routed through Web Audio API)

## Implementation Status

### ✅ What's Working
- System audio capture is properly configured
- VideoRecorder requests system audio
- Warnings are shown if system audio isn't captured
- Infrastructure is ready for Web Audio API TTS libraries

### ❌ What's Not Working
- TTS audio stream from Web Speech API (empty - API limitation)
- Recording TTS without system audio capture (requires different TTS library)

## Next Steps

1. **For immediate use**: Users must enable "Share system audio" when recording
2. **For proper solution**: Integrate a TTS library that supports Web Audio API (e.g., Piper TTS)

## Testing

To verify TTS is being recorded:

1. Enable video recording
2. **CRITICAL**: When browser prompts, check "Share system audio"
3. Start tour
4. Check console logs:
   - ✅ `System audio captured: 1 track(s)` = TTS will be recorded
   - ⚠️ `No system audio captured` = TTS will NOT be recorded
5. Export video and check if audio is present

## Code Changes Needed for Web Audio API TTS

If you integrate Piper TTS or similar:

```typescript
// Replace Web Speech API with Piper TTS
import { PiperTTS } from 'piper-tts';

// Initialize with Web Audio API output
const tts = new PiperTTS({
  outputToMediaStream: true, // Output to MediaStream
});

// Get the audio stream
const ttsStream = tts.getAudioStream();

// Connect to VideoRecorder
videoRecorder.setTTSAudioStream(ttsStream);
```

The current infrastructure is ready for this - just swap out the TTS implementation!

