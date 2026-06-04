# Input Field Filling Feature

## Overview

The Input Field Filling feature allows tours to automatically fill input fields with example values during the tour. This is particularly useful for demonstrating form interactions and showing users how to complete forms.

## Usage

### Basic Configuration

Add the `fillInput` property to any caption that targets an input field:

```typescript
{
  id: 'caption-1',
  text: 'This input field will be filled automatically.',
  targetSelector: '#my-input',
  duration: 3000,
  approved: true,
  fillInput: {
    value: 'Example Value',
    animationSpeed: 80,
    triggerEvents: true,
    focus: true,
    clearFirst: true
  }
}
```

### Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `value` | `string` | **Required** | The text value to fill into the input field |
| `selector` | `string` | `caption.targetSelector` | CSS selector for the input field (if different from targetSelector) |
| `animationSpeed` | `number` | `50` | Milliseconds per character for typing animation |
| `triggerEvents` | `boolean` | `true` | Whether to trigger input/change events (important for React/Vue) |
| `focus` | `boolean` | `true` | Whether to focus the input field before filling |
| `clearFirst` | `boolean` | `false` | Whether to clear the input before filling |

### Supported Input Types

- `<input type="text">`
- `<input type="email">`
- `<input type="password">`
- `<input type="number">`
- `<input type="tel">`
- `<input type="url">`
- `<input type="search">`
- `<textarea>`
- Elements with `contenteditable="true"`

### Events

The InputFiller emits the following events:

- `input:fill:start` - Emitted when filling starts
- `input:fill:complete` - Emitted when filling completes successfully
- `input:fill:error` - Emitted if an error occurs

Example event listener:

```typescript
engine.getEventBus().on('input:fill:start', (payload) => {
  console.log(`Filling ${payload.selector} with "${payload.value}"`);
});

engine.getEventBus().on('input:fill:complete', (payload) => {
  console.log(`Successfully filled ${payload.selector}`);
});

engine.getEventBus().on('input:fill:error', (payload) => {
  console.error(`Error filling ${payload.selector}:`, payload.error);
});
```

### Framework Compatibility

The InputFiller works with all JavaScript frameworks:

- **React**: Uses native event dispatching that React listens to
- **Vue**: Standard input events work with Vue's v-model
- **Angular**: Standard input events work with Angular's two-way binding
- **Vanilla JS**: Works with standard event listeners

### Example: Multiple Input Fields

You can fill multiple input fields in sequence by using multiple captions:

```typescript
{
  id: 'module-1',
  name: 'Form Demo',
  captions: [
    {
      id: 'caption-1',
      text: 'First, we fill the name field.',
      targetSelector: '#name-input',
      duration: 3000,
      approved: true,
      fillInput: {
        value: 'John Doe',
        animationSpeed: 80
      }
    },
    {
      id: 'caption-2',
      text: 'Next, we fill the email field.',
      targetSelector: '#email-input',
      duration: 3000,
      approved: true,
      fillInput: {
        value: 'john@example.com',
        animationSpeed: 80
      }
    }
  ]
}
```

### Programmatic Usage

You can also use the InputFiller directly:

```typescript
import { TourEngine } from '@your-package/core';

const engine = new TourEngine();
const inputFiller = engine.getInputFiller();

// Fill a single input
await inputFiller.fillInput('#my-input', 'Hello World', {
  animationSpeed: 100,
  triggerEvents: true,
  focus: true,
  clearFirst: false
});

// Fill multiple inputs sequentially
await inputFiller.fillMultiple([
  {
    selector: '#input-1',
    value: 'Value 1',
    options: { animationSpeed: 80 }
  },
  {
    selector: '#input-2',
    value: 'Value 2',
    options: { animationSpeed: 80 }
  }
]);
```

## Best Practices

1. **Animation Speed**: Use 50-100ms per character for a natural typing effect. Faster speeds (20-30ms) can feel rushed, while slower speeds (150ms+) can feel sluggish.

2. **Duration**: Make sure the caption `duration` is long enough to accommodate the typing animation. For example, a 10-character value with 80ms animation speed needs at least 800ms, plus time for the caption text.

3. **Event Triggering**: Always set `triggerEvents: true` when working with frameworks like React or Vue to ensure form validation and state updates work correctly.

4. **Focus**: Use `focus: true` to draw attention to the input field being filled.

5. **Clear First**: Use `clearFirst: true` when you want to demonstrate filling a field that might already have content.

## Demo

See the demo files for working examples:
- `demo/index.html` - Main demo
- `demos/react-demo/index.html` - React integration example
- `demos/vue-demo/index.html` - Vue integration example
- `demos/vanilla-demo/index.html` - Vanilla JS example

