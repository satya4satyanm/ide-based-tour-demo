# Button Click Ripple Effect

## Overview

The ripple effect provides visual feedback when buttons are clicked during tour playback. It creates a smooth, animated ripple that expands from the center of the button, making it clear which element is being interacted with.

## Features

- ✅ **Automatic Ripple Effect** - Enabled by default for all button clicks
- ✅ **Smooth Animation** - 600ms ease-out animation
- ✅ **Visual Feedback** - White semi-transparent ripple that expands outward
- ✅ **Non-Intrusive** - Doesn't interfere with button functionality
- ✅ **Framework-Agnostic** - Works with any button or clickable element

## How It Works

When a button is clicked during tour playback:

1. The ripple effect is automatically injected into the page
2. A white semi-transparent circle appears at the center of the button
3. The circle expands outward with a smooth animation
4. The ripple fades out as it expands
5. The ripple is automatically removed after animation completes

## Visual Appearance

- **Color**: Bright blue with 80% opacity (`rgba(59, 130, 246, 0.8)`)
- **Border**: Solid blue border for extra visibility
- **Glow**: Box shadow glow effect for prominence
- **Shape**: Perfect circle
- **Size**: Expands to 5x the original size (2.5x base size)
- **Duration**: 800ms animation with smooth easing
- **Position**: Center of the button
- **Layered Effect**: Dual ripple (blue outer + white inner) for more prominence

## Configuration

The ripple effect is enabled by default. You can control it in the action configuration:

```typescript
{
  id: 'caption-1',
  text: 'Click this button to see the ripple effect.',
  targetSelector: '#my-button',
  action: {
    type: 'click',
    selector: '#my-button',
    showRipple: true  // Enable ripple (default: true)
  }
}
```

To disable the ripple effect:

```typescript
{
  action: {
    type: 'click',
    selector: '#my-button',
    showRipple: false  // Disable ripple
  }
}
```

## Technical Details

### CSS Animation

The ripple effect uses enhanced CSS keyframe animations:

```css
@keyframes tour-ripple-animation {
  0% {
    transform: scale(0);
    opacity: 0.8;
  }
  50% {
    opacity: 0.6;
  }
  100% {
    transform: scale(5);
    opacity: 0;
  }
}

@keyframes tour-ripple-animation-inner {
  0% {
    transform: scale(0);
    opacity: 0.6;
  }
  100% {
    transform: scale(3);
    opacity: 0;
  }
}
```

The effect uses:
- **Dual ripples**: Blue outer ripple + white inner ripple
- **Smooth easing**: `cubic-bezier(0.4, 0, 0.2, 1)` for natural motion
- **Larger scale**: Expands to 5x for maximum visibility
- **Glow effect**: Box shadow for extra prominence

### Element Positioning

- The button is automatically set to `position: relative` if it's `static`
- The ripple is positioned absolutely within the button
- Original positioning is restored after animation

### Automatic Cleanup

- Ripple elements are automatically removed after 600ms
- No memory leaks or DOM pollution
- Multiple ripples can be active simultaneously

## Browser Compatibility

- ✅ Chrome/Edge (Chromium)
- ✅ Firefox
- ✅ Safari
- ✅ All modern browsers

## Usage in Demos

All demos automatically show ripple effects when buttons are clicked:

- **Main Demo** (`demo/index.html`) - Shows ripple on primary and secondary buttons
- **React Demo** (`demos/react-demo/index.html`) - Ripple works with React buttons
- **Vue Demo** (`demos/vue-demo/index.html`) - Ripple works with Vue buttons
- **Vanilla JS Demo** (`demos/vanilla-demo/index.html`) - Ripple works with standard buttons

## Customization

### Change Ripple Color

To customize the ripple color, you can override the CSS:

```css
.tour-ripple-effect {
  background: rgba(16, 185, 129, 0.8) !important; /* Green ripple */
  border-color: rgba(16, 185, 129, 1) !important;
  box-shadow: 0 0 20px rgba(16, 185, 129, 0.6) !important;
}
```

### Change Animation Duration

```css
.tour-ripple-effect {
  animation-duration: 800ms !important; /* Slower animation */
}
```

### Change Ripple Size

Modify the scale in the animation:

```css
@keyframes tour-ripple-animation {
  to {
    transform: scale(6); /* Larger ripple */
    opacity: 0;
  }
}
```

## Best Practices

1. **Keep Ripple Enabled** - Provides clear visual feedback
2. **Don't Override Styles** - Unless necessary for branding
3. **Test on Different Buttons** - Ensure ripple works with your button styles
4. **Consider Button Colors** - White ripple works best on dark buttons

## Examples

### Basic Button Click with Ripple

```typescript
{
  id: 'caption-1',
  text: 'Watch as I click this button. Notice the ripple effect!',
  targetSelector: '#submit-button',
  action: {
    type: 'click',
    selector: '#submit-button',
    showRipple: true  // Ripple enabled by default
  }
}
```

### Disabled Ripple

```typescript
{
  action: {
    type: 'click',
    selector: '#my-button',
    showRipple: false  // No ripple effect
  }
}
```

## Video Recording

The ripple effect is automatically captured in video recordings, providing clear visual feedback of button interactions during tour playback.

## Troubleshooting

### Ripple Not Showing

1. Check that `showRipple` is not set to `false`
2. Verify the button element exists
3. Check browser console for errors
4. Ensure button has visible dimensions

### Ripple Position Incorrect

- The ripple appears at the center of the button
- If button is very small, ripple may extend beyond button bounds
- Ensure button has `overflow: visible` or the ripple will be clipped

### Multiple Ripples

- Multiple ripples can appear if buttons are clicked rapidly
- Each ripple is independent and cleans up automatically
- This is normal behavior

## Implementation Details

The ripple effect is implemented in `ActionManager.ts`:

- `createRippleEffect()` - Creates and animates the ripple
- `injectRippleStyles()` - Injects CSS animation styles
- Automatically called during `clickElement()` execution

The ripple effect is part of the core tour engine and requires no additional setup.

