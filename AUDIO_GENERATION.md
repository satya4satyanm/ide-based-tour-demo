# Audio Generation Guide

This guide explains how to generate pre-recorded audio files for tour captions using open-source TTS tools, and how to use them in your tours.

## Overview

The tour runtime supports pre-generated audio files that are played in sync with captions during tours. This ensures consistent, high-quality audio that is clearly recorded into videos.

## Features

- ✅ Pre-generate audio files using open-source TTS tools (`espeak-ng` or macOS `say`)
- ✅ Automatic audio file loading and playback
- ✅ Synchronized playback with captions
- ✅ Web Audio API routing for video recording
- ✅ Fallback to Web Speech API if audio files are not available

## Prerequisites

### Install TTS Engine

Choose one of the following:

**Option 1: espeak-ng (Cross-platform, Recommended)**
```bash
# macOS
brew install espeak-ng

# Ubuntu/Debian
sudo apt-get install espeak-ng

# Windows
# Download from https://github.com/espeak-ng/espeak-ng
```

**Option 2: macOS Built-in `say` Command**
- Already available on macOS, no installation needed

## Generating Audio Files

### Basic Usage

```bash
npm run generate-audio [config-file]
```

### Examples

```bash
# Generate audio for demo tour
npm run generate-audio demo/index.html

# Generate audio for a specific tour config
npm run generate-audio demos/react-demo/index.html
```

### Output

The script will:
1. Extract tour configuration from the HTML/JSON file
2. Generate audio files for each caption using TTS
3. Save audio files to `[config-dir]/audio/` directory
4. Create an audio map JSON file (`[tour-id]-audio-map.json`)

### Audio File Format

- **Format**: WAV (16-bit PCM)
- **Naming**: `{tour-id}-{caption-id}.wav`
- **Location**: `[config-dir]/audio/`

Example:
```
demo/
  audio/
    demo-tour-caption-1.wav
    demo-tour-caption-2.wav
    demo-tour-audio-map.json
```

## Using Pre-Generated Audio in Tours

### Automatic Loading

The demo automatically loads audio files if they exist. The audio map is loaded from:
```
./audio/{tour-id}-audio-map.json
```

### Manual Setup

If you want to manually set up audio files:

```javascript
import { TourEngine } from './dist/core/index.js';

const engine = new TourEngine();

// Initialize tour
engine.initialize(tourConfig);

// Load audio file map
const audioMap = {
  'caption-1': './audio/demo-tour-caption-1.wav',
  'caption-2': './audio/demo-tour-caption-2.wav',
  // ... more captions
};

const ttsManager = engine.getTextToSpeechManager();
if (ttsManager) {
  ttsManager.setAudioFileMap(audioMap);
}
```

## How It Works

1. **Audio Generation**: The `generate-audio` script extracts captions from tour configs and generates WAV files using TTS.

2. **Audio Loading**: When a tour starts, the runtime automatically loads the audio map JSON file.

3. **Playback**: When a caption is shown:
   - If an audio file exists for that caption, it's played via Web Audio API
   - If no audio file exists, falls back to Web Speech API

4. **Video Recording**: Audio is routed through Web Audio API, ensuring it's captured when recording video with tab audio enabled.

## TTS Engine Configuration

### espeak-ng Options

The script uses these default settings:
- **Voice**: `en+f4` (Female English voice, more natural than f3)
- **Speed**: 160 words per minute (professional pace)
- **Pitch**: 55 (0-99, slightly higher for more natural sound)
- **Amplitude**: 100 (0-200)

### macOS `say` Options

The script uses these default settings:
- **Voice**: `Samantha` (High-quality female voice - professional, natural)
- **Rate**: 160 words per minute (professional pace)

**Note**: Samantha is one of the highest quality voices available on macOS, providing a professional, natural-sounding female voice perfect for demo presentations.

### Customizing Voice/Settings

Edit `scripts/generate-audio.js` to customize TTS settings:

```javascript
const options = {
  voice: 'Samantha',     // macOS say voice (Samantha, Karen, Moira, Tessa)
  speed: 160,            // Words per minute (professional pace)
  pitch: 55,             // Pitch (0-99, higher = more natural)
  amplitude: 100,        // Amplitude (0-200)
  rate: 160              // Rate for macOS say (professional pace)
};
```

**Available macOS Female Voices:**
- `Samantha` (en_US) - Recommended: High-quality, professional, natural
- `Karen` (en_AU) - Australian accent
- `Moira` (en_IE) - Irish accent
- `Tessa` (en_ZA) - South African accent

To see all available voices: `say -v '?'`

## Troubleshooting

### Audio Files Not Playing

1. **Check audio map file exists**: `./audio/{tour-id}-audio-map.json`
2. **Verify file paths**: Ensure audio files are in the correct location
3. **Check browser console**: Look for loading errors
4. **Verify Web Audio API support**: Modern browsers support Web Audio API

### Audio Generation Fails

1. **Check TTS engine installed**: Run `which espeak-ng` or `which say`
2. **Verify tour config**: Ensure captions have valid text
3. **Check file permissions**: Ensure write access to output directory

### Audio Not Recorded in Video

1. **Enable audio capture**: Ensure `enableAudioCapture: true` in TTS manager
2. **Select tab audio**: When recording, select "Share tab audio" option
3. **Check Web Audio API**: Verify browser supports Web Audio API

## Best Practices

1. **Generate audio before deployment**: Run `npm run generate-audio` before deploying tours
2. **Version control audio files**: Commit audio files to git for consistency
3. **Test audio playback**: Verify audio plays correctly before recording videos
4. **Use consistent TTS settings**: Use the same voice/settings for all captions

## Integration with Video Recording

When recording videos:

1. Enable video recording: `engine.setVideoRecordingEnabled(true)`
2. Enable TTS with audio capture: Already enabled by default
3. Start tour: Audio will play automatically
4. Select tab audio: When browser prompts, select "Share tab audio"
5. Record: Audio will be captured along with video

The pre-generated audio files ensure consistent, high-quality audio in your recorded videos.

