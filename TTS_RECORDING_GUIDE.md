# TTS Audio Recording Guide

## Problem

Text-to-speech (TTS) audio from the Web Speech API is not automatically captured by screen recording tools because it plays through the system audio output, not through a MediaStream that can be directly recorded.

## Solution

The tour demo app now includes enhanced audio capture that can record TTS audio when system audio is enabled during screen recording.

## How to Record TTS Audio

### Step 1: Enable Video Recording

```javascript
engine.setVideoRecordingEnabled(true, {
  captureSystemAudio: true, // This is the key option!
  videoFileName: 'my-tour-recording'
});
```

### Step 2: Enable System Audio When Prompted

When you start the tour and the browser prompts for screen sharing:

1. **Chrome/Edge**: 
   - Check the box "Share system audio" or "Share tab audio"
   - This is usually at the bottom of the sharing dialog
   - ✅ **This is required for TTS audio to be recorded**

2. **Firefox**:
   - Select "Share system audio" option
   - ✅ **This is required for TTS audio to be recorded**

3. **Safari**:
   - Enable "Share system audio" in the sharing dialog
   - ✅ **This is required for TTS audio to be recorded**

### Step 3: Verify Audio Capture

The app will log a message indicating whether system audio was captured:

- ✅ **Success**: `System audio captured: 1 audio track(s) - TTS audio will be recorded`
- ⚠️ **Warning**: `No system audio captured. TTS audio will not be recorded.`

## Important Notes

### Browser Limitations

- **System audio capture is not available in all browsers**
- Chrome/Edge: ✅ Supported (best support)
- Firefox: ✅ Supported
- Safari: ⚠️ Limited support (may vary by version)

### Why TTS Audio Isn't Captured by Default

The Web Speech API outputs audio directly to the system audio output. To capture it:

1. The browser must support system audio capture (`getDisplayMedia` with audio)
2. The user must explicitly enable "Share system audio" when prompted
3. The browser must have permission to capture system audio

### Alternative Solutions

If system audio capture doesn't work in your browser:

1. **Use a screen recorder with system audio support**:
   - OBS Studio (free, open source)
   - QuickTime (macOS)
   - Windows Game Bar (Windows)

2. **Use a TTS library that outputs to Web Audio API**:
   - These can output directly to a MediaStream
   - Examples: Piper TTS (via WebAssembly), Coqui TTS

3. **Post-process the video**:
   - Record video separately
   - Generate TTS audio separately
   - Combine them using FFmpeg or video editing software

## Code Example

```javascript
// Enable video recording with system audio capture
engine.setVideoRecordingEnabled(true, {
  videoFileName: 'tour-with-tts',
  captureSystemAudio: true, // Enable system audio (includes TTS)
  includeMicrophone: false, // Set to true if you also want microphone
});

// Start the tour
await engine.start();

// The recording will automatically:
// 1. Start when tour starts
// 2. Capture system audio (including TTS)
// 3. Export when tour completes
```

## Troubleshooting

### TTS Audio Not Recorded

1. **Check browser console**:
   - Look for warning messages about system audio
   - Verify that audio tracks are present

2. **Verify browser support**:
   ```javascript
   // Check if system audio capture is supported
   const stream = await navigator.mediaDevices.getDisplayMedia({
     video: true,
     audio: true
   });
   const audioTracks = stream.getAudioTracks();
   console.log('Audio tracks:', audioTracks.length);
   ```

3. **Ensure "Share system audio" is enabled**:
   - When the browser prompts, make sure to check this option
   - It's easy to miss this checkbox!

### Video Has No Audio

- Check if system audio was captured (check console logs)
- Verify the exported video file has audio tracks
- Try playing the video in a media player that shows audio tracks

### Audio Quality Issues

- System audio capture may have lower quality than direct capture
- Consider using a dedicated screen recorder for better quality
- Adjust browser audio settings if available

## Best Practices

1. **Always enable system audio** when recording tours with TTS
2. **Test recording** before creating final tours
3. **Check console logs** to verify audio capture
4. **Use Chrome/Edge** for best system audio support
5. **Document the requirement** for users who will be recording

## Future Improvements

Potential future enhancements:

1. **Web Audio API TTS**: Use a TTS library that outputs directly to Web Audio API
2. **Audio mixing**: Better mixing of system audio + microphone
3. **Audio quality settings**: Configurable audio bitrate and quality
4. **Real-time audio monitoring**: Visual feedback when audio is being captured

