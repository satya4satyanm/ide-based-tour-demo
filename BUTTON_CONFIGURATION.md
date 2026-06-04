# Button Click Configuration Guide

## Overview

Button clicks during tours are configured alongside captions using the `action` property. The engine clicks **existing buttons** in the page based on CSS selectors - it does not create buttons dynamically.

## Configuration Pattern

Buttons are configured as part of captions with actions:

```typescript
{
  id: 'caption-1',
  text: 'Watch as I click this button to demonstrate its functionality.',
  targetSelector: '#demo-button-1',  // Highlights the button
  duration: 3500,
  approved: true,
  action: {
    type: 'click',
    selector: '#demo-button-1',      // Clicks this button
    delay: 1000,                     // Wait 1s before clicking
    waitAfter: 500,                  // Wait 500ms after clicking
    showRipple: true                 // Show ripple effect (default)
  }
}
```

## Key Points

1. **Buttons Must Exist**: The button must already exist in the HTML/DOM
2. **CSS Selector**: Use CSS selectors to target buttons (`#id`, `.class`, etc.)
3. **Caption + Action**: Button clicks are configured alongside captions
4. **No Dynamic Creation**: The engine does not create buttons - it only clicks existing ones

## Demo Examples

### Main Demo (`demo/index.html`)

**HTML:**
```html
<button id="demo-button-1" onclick="handleButtonClick('Primary Action clicked!')">
  Primary Action
</button>
<button id="demo-button-2" onclick="handleButtonClick('Secondary Action clicked!')">
  Secondary Action
</button>
```

**Configuration:**
```typescript
{
  id: 'caption-3',
  text: 'This is a primary action button. Let me click it to demonstrate its functionality.',
  targetSelector: '#demo-button-1',
  action: {
    type: 'click',
    selector: '#demo-button-1',
    delay: 1000,
    waitAfter: 500
  }
}
```

### React Demo (`demos/react-demo/index.html`)

**JSX:**
```jsx
<button id="demo-button-1" className="btn-primary" onClick={() => alert('Demo Button 1 clicked!')}>
  Demo Button 1
</button>
```

**Configuration:**
```typescript
{
  id: 'caption-4b',
  text: 'Now let me click this button to demonstrate button interactions during the tour.',
  targetSelector: '#demo-button-1',
  action: {
    type: 'click',
    selector: '#demo-button-1',
    delay: 1000,
    waitAfter: 500
  }
}
```

### Vue Demo (`demos/vue-demo/index.html`)

**Template:**
```html
<button id="demo-button-1" class="btn-primary" @click="handleDemoClick">
  Demo Button 1
</button>
```

**Methods:**
```javascript
methods: {
  handleDemoClick() {
    alert('Demo Button 1 clicked!');
  }
}
```

**Configuration:**
```typescript
{
  id: 'caption-4b',
  text: 'Now let me click this button to demonstrate button interactions during the tour.',
  targetSelector: '#demo-button-1',
  action: {
    type: 'click',
    selector: '#demo-button-1',
    delay: 1000,
    waitAfter: 500
  }
}
```

### Vanilla JS Demo (`demos/vanilla-demo/index.html`)

**HTML:**
```html
<button id="demo-button-1" class="btn-primary" onclick="alert('Demo Button 1 clicked!')">
  Demo Button 1
</button>
```

**Configuration:**
```typescript
{
  id: 'caption-4b',
  text: 'Now let me click this button to demonstrate button interactions during the tour.',
  targetSelector: '#demo-button-1',
  action: {
    type: 'click',
    selector: '#demo-button-1',
    delay: 1000,
    waitAfter: 500
  }
}
```

## Action Configuration Options

```typescript
action: {
  type: 'click',              // Required: 'click' or 'api'
  selector: '#demo-button-1', // Required: CSS selector for button
  delay: 1000,                // Optional: Wait before clicking (ms)
  waitAfter: 500,             // Optional: Wait after clicking (ms)
  showRipple: true           // Optional: Show ripple effect (default: true)
}
```

## How It Works

1. **Caption is shown** - The caption text is displayed
2. **Button is highlighted** - The button specified in `targetSelector` is highlighted
3. **Ripple effect appears** - Visual ripple effect shows on the button
4. **Button is clicked** - The engine clicks the button using the `selector`
5. **Button's onclick handler fires** - The button's existing click handler executes
6. **Caption continues** - The caption remains visible for the specified duration

## Best Practices

1. **Use IDs**: Prefer `id` selectors (`#button-id`) over classes for reliability
2. **Match Selectors**: Ensure `targetSelector` and `action.selector` match the same button
3. **Add Buttons First**: Create buttons in HTML before configuring tour actions
4. **Test Selectors**: Verify selectors work before adding to tour config
5. **Clear Labels**: Use descriptive button text and IDs

## Common Patterns

### Multiple Buttons

```typescript
// Button 1
{
  id: 'caption-1',
  text: 'Click the first button.',
  targetSelector: '#button-1',
  action: {
    type: 'click',
    selector: '#button-1'
  }
}

// Button 2
{
  id: 'caption-2',
  text: 'Now click the second button.',
  targetSelector: '#button-2',
  action: {
    type: 'click',
    selector: '#button-2'
  }
}
```

### Button with Delay

```typescript
{
  id: 'caption-1',
  text: 'I will click this button in a moment.',
  targetSelector: '#my-button',
  action: {
    type: 'click',
    selector: '#my-button',
    delay: 2000  // Wait 2 seconds before clicking
  }
}
```

### Button without Ripple

```typescript
{
  id: 'caption-1',
  text: 'Clicking this button silently.',
  targetSelector: '#my-button',
  action: {
    type: 'click',
    selector: '#my-button',
    showRipple: false  // No ripple effect
  }
}
```

## Troubleshooting

### Button Not Clicking

1. **Check Selector**: Verify the selector matches an existing button
2. **Check Timing**: Ensure button exists when tour reaches that caption
3. **Check Console**: Look for errors in browser console
4. **Test Selector**: Use `document.querySelector('#your-selector')` in console

### Button Not Visible

1. **Check CSS**: Ensure button is visible (not `display: none`)
2. **Check Z-index**: Ensure button is not behind other elements
3. **Check Position**: Verify button is in viewport

### Ripple Not Showing

1. **Check showRipple**: Ensure `showRipple: true` (or not set, defaults to true)
2. **Check Button Size**: Very small buttons may have subtle ripples
3. **Check Browser**: Ensure modern browser support

## Summary

- ✅ Buttons must exist in HTML before tour runs
- ✅ Configure button clicks using `action` property in captions
- ✅ Use CSS selectors to target buttons
- ✅ Engine clicks existing buttons - does not create them
- ✅ Ripple effect provides visual feedback
- ✅ Button click handlers execute normally

