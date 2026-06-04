# Automated Actions Feature

## Overview

The Automated Actions feature allows tours to automatically perform interactive actions during playback, including:
- **Input Field Filling**: Automatically fill input fields with customizable values
- **Button Clicks**: Automatically click buttons and interactive elements
- **API Call Simulation**: Simulate API calls and display results

All actions are narrated with captions and audio generation.

## Features

### 1. Input Field Filling ✅

Input fields are automatically filled during tour playback with customizable values.

**Configuration:**
```typescript
{
  id: 'caption-1',
  text: 'Watch as I fill this input field with an example name: John Doe.',
  targetSelector: '#name-input',
  fillInput: {
    value: 'John Doe',           // Customizable value
    animationSpeed: 80,          // Typing speed (ms per character)
    triggerEvents: true,         // Trigger framework events
    focus: true,                 // Focus input before filling
    clearFirst: true             // Clear existing value first
  }
}
```

**Customizable Values:**
- Change the `value` property to any text you want
- Values are automatically narrated in the caption text
- Audio is generated for the caption including the value

### 2. Button Clicks ✅

Buttons are automatically clicked during tour playback.

**Configuration:**
```typescript
{
  id: 'caption-2',
  text: 'Now let me click this button to demonstrate its functionality.',
  targetSelector: '#submit-button',
  action: {
    type: 'click',
    selector: '#submit-button',
    delay: 1000,        // Wait 1 second before clicking
    waitAfter: 500     // Wait 500ms after clicking
  }
}
```

**Features:**
- Automatically scrolls element into view
- Focuses the element before clicking
- Triggers mouse events for compatibility
- Works with buttons, links, and other clickable elements

### 3. API Call Simulation ✅

API calls are simulated and results are displayed in a floating container.

**Configuration:**
```typescript
{
  id: 'caption-3',
  text: 'Let me demonstrate an API call. I will fetch user data from the server.',
  action: {
    type: 'api',
    apiCall: {
      name: 'Fetch User Data',           // Display name
      url: '/api/users/123',            // API endpoint
      method: 'GET',                    // HTTP method
      delay: 1500,                       // Simulated delay (ms)
      response: {                        // Mock response
        success: true,
        data: {
          id: 123,
          name: 'John Doe',
          email: 'john@example.com'
        }
      },
      displayDuration: 4000             // How long to show result (ms)
    }
  }
}
```

**Features:**
- Shows loading state
- Displays API response in a floating container
- Customizable response data
- Automatic result display and hiding
- Error handling with error display

## Customization Guide

### Customizing Input Values

1. **In Tour Configuration:**
```typescript
fillInput: {
  value: 'Your Custom Value Here'
}
```

2. **Update Caption Text:**
Make sure the caption text mentions the value:
```typescript
text: 'Watch as I fill this field with: Your Custom Value Here.'
```

3. **Generate Audio:**
Run the audio generation script to create audio for the updated caption:
```bash
npm run generate-audio demo/index.html
```

### Customizing Button Actions

1. **Change Selector:**
```typescript
action: {
  type: 'click',
  selector: '#your-button-id'
}
```

2. **Adjust Timing:**
```typescript
action: {
  type: 'click',
  selector: '#button',
  delay: 2000,      // Wait 2 seconds before clicking
  waitAfter: 1000  // Wait 1 second after clicking
}
```

### Customizing API Calls

1. **Change API Details:**
```typescript
apiCall: {
  name: 'Your API Name',
  url: '/api/your-endpoint',
  method: 'POST',
  response: {
    // Your custom response
    success: true,
    data: { /* your data */ }
  }
}
```

2. **Adjust Display:**
```typescript
apiCall: {
  delay: 2000,              // Longer loading time
  displayDuration: 5000     // Show result longer
}
```

## Audio Generation

All captions (including action captions) automatically generate audio when you run:

```bash
npm run generate-audio [demo-file]
```

**Examples:**
```bash
# Generate audio for main demo
npm run generate-audio demo/index.html

# Generate audio for React demo
npm run generate-audio demos/react-demo/index.html

# Generate audio for Vue demo
npm run generate-audio demos/vue-demo/index.html

# Generate audio for Vanilla JS demo
npm run generate-audio demos/vanilla-demo/index.html
```

The script will:
1. Extract all captions from the tour configuration
2. Generate audio files for each caption (including action captions)
3. Create an audio map JSON file
4. Save files to `[demo-dir]/audio/` directory

## Events

All actions emit events that you can listen to:

### Input Filling Events
- `input:fill:start` - Filling started
- `input:fill:complete` - Filling completed
- `input:fill:error` - Error occurred

### Button Click Events
- `action:click:start` - Click started
- `action:click:complete` - Click completed
- `action:click:error` - Error occurred

### API Call Events
- `action:api:start` - API call started
- `action:api:complete` - API call completed
- `action:api:error` - Error occurred

**Example Event Listeners:**
```typescript
engine.getEventBus().on('action:click:complete', (payload) => {
  console.log(`Button clicked: ${payload.selector}`);
});

engine.getEventBus().on('action:api:complete', (payload) => {
  console.log(`API call completed: ${payload.name}`);
  console.log(`Response:`, payload.response);
});
```

## Best Practices

1. **Caption Text:**
   - Always narrate what action is being performed
   - Include the value being filled or action being taken
   - Example: "Watch as I fill this field with: John Doe"

2. **Timing:**
   - Ensure caption duration is long enough for the action
   - Input filling: duration should be at least (value length × animationSpeed) + 1000ms
   - Button clicks: duration should be at least delay + waitAfter + 1000ms
   - API calls: duration should be at least delay + displayDuration + 1000ms

3. **Audio Generation:**
   - Generate audio after finalizing all caption texts
   - Re-generate audio if you change caption text
   - Audio files are automatically loaded if they exist

4. **Video Recording:**
   - Enable video recording to capture all actions
   - Actions are automatically recorded during tour playback
   - Audio narration is included in the video

## Examples

See the demo files for complete examples:
- `demo/index.html` - Main demo with all features
- `demos/react-demo/index.html` - React integration
- `demos/vue-demo/index.html` - Vue integration
- `demos/vanilla-demo/index.html` - Vanilla JS example

## Troubleshooting

### Actions Not Performing
- Check that selectors are correct
- Verify elements exist in the DOM
- Check browser console for errors

### Audio Not Playing
- Ensure audio files are generated
- Check audio map JSON file exists
- Verify audio file paths are correct

### API Results Not Displaying
- Check that ActionManager is initialized
- Verify API call configuration is correct
- Check browser console for errors

