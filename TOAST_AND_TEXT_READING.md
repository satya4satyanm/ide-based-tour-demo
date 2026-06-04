# Toast Messages and Text Reading Features

## Overview

The tour engine now includes two powerful features:
1. **Toast Manager** - Replaces blocking browser alerts with elegant toast notifications
2. **Text Reader** - Reads text from DOM elements and uses it in captions

Both features are core engine functionality, not demo-specific.

## Toast Manager

### Features

- ✅ **Non-blocking** - Toast messages don't interrupt tour flow
- ✅ **Automatic Interception** - Automatically intercepts `alert()` calls during button clicks
- ✅ **Multiple Types** - Success, info, warning, error
- ✅ **Auto-dismiss** - Automatically dismisses after 3 seconds (configurable)
- ✅ **Click to dismiss** - Users can click to dismiss early
- ✅ **Visual Feedback** - Elegant animations and styling

### How It Works

When a button with `alert()` is clicked during tour playback:

1. Engine intercepts the `alert()` call
2. Shows a toast notification instead
3. Tour continues without interruption
4. Toast auto-dismisses after 3 seconds

### Example

**HTML:**
```html
<button onclick="alert('Button clicked!')">Click Me</button>
```

**Result:**
- Alert is intercepted
- Toast notification appears at top center
- Tour continues smoothly
- No blocking dialog

### Toast Types

```typescript
// Success (green)
toastManager.show('Operation successful!', { type: 'success' });

// Info (blue)
toastManager.show('Information message', { type: 'info' });

// Warning (orange)
toastManager.show('Warning message', { type: 'warning' });

// Error (red)
toastManager.show('Error occurred', { type: 'error' });
```

### Configuration

Toast messages are automatically enabled. No configuration needed!

## Text Reader

### Features

- ✅ **Read Element Text** - Reads text from any DOM element
- ✅ **Dynamic Captions** - Updates caption text with read content
- ✅ **Prefix/Suffix** - Add text before/after read content
- ✅ **Wait for Elements** - Optionally wait for elements to appear
- ✅ **Event Emission** - Emits events for monitoring

### Configuration

Add `readText` to any caption:

```typescript
{
  id: 'caption-1',
  text: 'Reading button text...',
  targetSelector: '#my-button',
  readText: {
    selector: '#my-button',        // Element to read from
    prefix: 'The button text is: ', // Text before read content
    suffix: '.',                    // Text after read content
    includeChildren: true,          // Include child text (default: true)
    trim: true,                     // Trim whitespace (default: true)
    waitForElement: false,         // Wait for element (default: false)
    timeout: 5000                   // Wait timeout (default: 5000ms)
  }
}
```

### How It Works

1. **Before caption is shown**, engine reads text from specified element
2. **Text is extracted** from the element (including or excluding children)
3. **Caption text is updated** with prefix + read text + suffix
4. **Caption is displayed** with the updated text
5. **TTS speaks** the updated caption text

### Example

**HTML:**
```html
<button id="demo-button">Click Me</button>
```

**Configuration:**
```typescript
{
  id: 'caption-1',
  text: 'Reading button...',
  readText: {
    selector: '#demo-button',
    prefix: 'The button text is: ',
    suffix: '. This was read from the element.'
  }
}
```

**Result:**
Caption shows: "The button text is: Click Me. This was read from the element."

### Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `selector` | `string` | **Required** | CSS selector for element to read |
| `prefix` | `string` | `''` | Text to add before read content |
| `suffix` | `string` | `''` | Text to add after read content |
| `includeChildren` | `boolean` | `true` | Include text from child elements |
| `trim` | `boolean` | `true` | Trim whitespace from text |
| `waitForElement` | `boolean` | `false` | Wait for element to appear |
| `timeout` | `number` | `5000` | Timeout for waiting (ms) |

### Use Cases

1. **Dynamic Content** - Read text that changes dynamically
2. **User Input** - Read values from input fields
3. **Button Labels** - Read button text for narration
4. **Status Messages** - Read status or error messages
5. **Form Values** - Read form field values

## Integration Examples

### Button Click with Toast and Text Reading

```typescript
{
  id: 'caption-1',
  text: 'Clicking button and reading its text...',
  targetSelector: '#submit-button',
  action: {
    type: 'click',
    selector: '#submit-button'
  },
  readText: {
    selector: '#submit-button',
    prefix: 'Button text: ',
    suffix: ' was clicked.'
  }
}
```

### Reading Multiple Elements

```typescript
// Read from first element
{
  id: 'caption-1',
  readText: {
    selector: '#name-input',
    prefix: 'Name field contains: '
  }
}

// Read from second element
{
  id: 'caption-2',
  readText: {
    selector: '#email-input',
    prefix: 'Email field contains: '
  }
}
```

### Reading with Wait

```typescript
{
  id: 'caption-1',
  readText: {
    selector: '#dynamic-content',
    waitForElement: true,
    timeout: 10000,
    prefix: 'Content loaded: '
  }
}
```

## Events

### Toast Events

- `toast:show` - Emitted when toast is shown
- `toast:dismiss` - Emitted when toast is dismissed

### Text Reading Events

- `text:read:start` - Emitted when reading starts
- `text:read:complete` - Emitted when reading completes
- `text:read:error` - Emitted if error occurs

**Example:**
```typescript
eventBus.on('toast:show', (payload) => {
  console.log(`Toast shown: ${payload.message}`);
});

eventBus.on('text:read:complete', (payload) => {
  console.log(`Text read from ${payload.selector}: ${payload.text}`);
});
```

## Demo Updates

All demos have been updated to showcase these features:

### Main Demo (`demo/index.html`)
- ✅ Buttons use `alert()` - automatically intercepted
- ✅ Text reading examples for buttons
- ✅ Toast notifications for button clicks

### React Demo (`demos/react-demo/index.html`)
- ✅ Button with `alert()` handler
- ✅ Text reading configuration
- ✅ Toast notifications

### Vue Demo (`demos/vue-demo/index.html`)
- ✅ Button with `alert()` handler
- ✅ Text reading configuration
- ✅ Toast notifications

### Vanilla JS Demo (`demos/vanilla-demo/index.html`)
- ✅ Button with `alert()` handler
- ✅ Text reading configuration
- ✅ Toast notifications

## Best Practices

1. **Use Toast for Feedback** - Replace `alert()` with toast for better UX
2. **Read Dynamic Content** - Use text reading for content that changes
3. **Add Context** - Use prefix/suffix to add context to read text
4. **Wait for Elements** - Use `waitForElement: true` for dynamic content
5. **Test Selectors** - Verify selectors work before adding to config

## Troubleshooting

### Toast Not Showing

- Check that button uses `alert()` (not custom handlers)
- Verify engine is intercepting alerts
- Check browser console for errors

### Text Not Reading

- Verify selector matches element
- Check element exists when reading
- Use `waitForElement: true` for dynamic content
- Check browser console for errors

### Caption Not Updating

- Verify `readText` configuration is correct
- Check that text was successfully read
- Ensure UI renderer is enabled

## Summary

- ✅ **Toast Manager** - Automatic, non-blocking notifications
- ✅ **Text Reader** - Dynamic caption text from elements
- ✅ **Core Engine** - Both features are engine-level
- ✅ **All Demos Updated** - Ready to use
- ✅ **No Configuration Needed** - Toast works automatically
- ✅ **Easy Configuration** - Simple `readText` config for text reading

Both features enhance the tour experience by providing better feedback and dynamic content handling!

