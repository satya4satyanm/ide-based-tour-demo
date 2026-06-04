# InputFiller API Reference

Complete API documentation for the InputFiller class, including all methods, events, and configuration options.

## Table of Contents

- [Class: InputFiller](#class-inputfiller)
- [Static Methods](#static-methods)
- [Instance Methods](#instance-methods)
- [Events](#events)
- [Type Definitions](#type-definitions)
- [Framework-Specific Examples](#framework-specific-examples)

## Class: InputFiller

The `InputFiller` class provides functionality to fill input fields with animated typing effects and proper event triggering for framework compatibility.

### Constructor

```typescript
constructor(eventBus: EventBus)
```

Creates a new InputFiller instance.

**Parameters:**
- `eventBus` (EventBus): The event bus instance for emitting events

**Example:**
```typescript
import { InputFiller, EventBus } from '@your-package/core';

const eventBus = new EventBus();
const inputFiller = new InputFiller(eventBus);
```

### Accessing InputFiller from TourEngine

```typescript
import { TourEngine } from '@your-package/core';

const engine = new TourEngine();
const inputFiller = engine.getInputFiller();
```

## Static Methods

### `isSupported()`

```typescript
static isSupported(): boolean
```

Checks if input filling is supported in the current environment.

**Returns:** `boolean` - `true` if supported, `false` otherwise

**Example:**
```typescript
if (InputFiller.isSupported()) {
  // Input filling is available
  await inputFiller.fillInput('#my-input', 'Hello');
} else {
  console.warn('Input filling not supported');
}
```

## Instance Methods

### `fillInput()`

```typescript
async fillInput(
  selector: string,
  value: string,
  options?: FillInputOptions
): Promise<void>
```

Fills an input field with animated typing effect.

**Parameters:**
- `selector` (string): CSS selector for the input field
- `value` (string): The text value to fill
- `options` (FillInputOptions, optional): Configuration options

**Returns:** `Promise<void>` - Resolves when filling is complete

**Throws:** `Error` - If element is not found or not editable

**Example:**
```typescript
// Basic usage
await inputFiller.fillInput('#username', 'john.doe');

// With options
await inputFiller.fillInput('#email', 'john@example.com', {
  animationSpeed: 100,
  triggerEvents: true,
  focus: true,
  clearFirst: true
});
```

### `fillMultiple()`

```typescript
async fillMultiple(
  inputs: Array<FillInputConfig>
): Promise<void>
```

Fills multiple input fields sequentially.

**Parameters:**
- `inputs` (Array<FillInputConfig>): Array of input configurations

**Returns:** `Promise<void>` - Resolves when all inputs are filled

**Example:**
```typescript
await inputFiller.fillMultiple([
  {
    selector: '#firstName',
    value: 'John',
    options: { animationSpeed: 80 }
  },
  {
    selector: '#lastName',
    value: 'Doe',
    options: { animationSpeed: 80 }
  },
  {
    selector: '#email',
    value: 'john@example.com',
    options: { animationSpeed: 80 }
  }
]);
```

## Type Definitions

### `FillInputOptions`

```typescript
interface FillInputOptions {
  /** Animation speed in milliseconds per character (default: 50) */
  animationSpeed?: number;
  
  /** Whether to trigger input/change events (default: true) */
  triggerEvents?: boolean;
  
  /** Whether to focus the input field before filling (default: true) */
  focus?: boolean;
  
  /** Whether to clear the input before filling (default: false) */
  clearFirst?: boolean;
}
```

### `FillInputConfig`

```typescript
interface FillInputConfig {
  /** CSS selector for the input field */
  selector: string;
  
  /** Value to fill */
  value: string;
  
  /** Optional configuration */
  options?: FillInputOptions;
}
```

## Events

The InputFiller emits events through the EventBus. Listen to these events to track input filling progress.

### `input:fill:start`

Emitted when filling starts.

**Payload:**
```typescript
{
  selector: string;  // CSS selector of the input field
  value: string;     // Value being filled
}
```

**Example:**
```typescript
eventBus.on('input:fill:start', (payload) => {
  console.log(`Starting to fill ${payload.selector} with "${payload.value}"`);
});
```

### `input:fill:complete`

Emitted when filling completes successfully.

**Payload:**
```typescript
{
  selector: string;  // CSS selector of the input field
  value: string;     // Value that was filled
}
```

**Example:**
```typescript
eventBus.on('input:fill:complete', (payload) => {
  console.log(`Successfully filled ${payload.selector}`);
});
```

### `input:fill:error`

Emitted when an error occurs during filling.

**Payload:**
```typescript
{
  selector: string;  // CSS selector of the input field
  error: Error;      // Error object
}
```

**Example:**
```typescript
eventBus.on('input:fill:error', (payload) => {
  console.error(`Error filling ${payload.selector}:`, payload.error);
});
```

## Framework-Specific Examples

### React

```typescript
import React, { useState, useEffect } from 'react';
import { TourEngine } from '@your-package/core';

function MyComponent() {
  const [inputValue, setInputValue] = useState('');
  const engine = new TourEngine();

  useEffect(() => {
    const inputFiller = engine.getInputFiller();
    
    // Fill input programmatically
    inputFiller.fillInput('#my-input', 'React Value', {
      triggerEvents: true, // Important for React state updates
      animationSpeed: 80
    });
  }, []);

  return (
    <input
      id="my-input"
      type="text"
      value={inputValue}
      onChange={(e) => setInputValue(e.target.value)}
    />
  );
}
```

### Vue 3

```vue
<template>
  <input id="my-input" v-model="inputValue" type="text" />
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { TourEngine } from '@your-package/core';

const inputValue = ref('');
const engine = new TourEngine();

onMounted(() => {
  const inputFiller = engine.getInputFiller();
  
  inputFiller.fillInput('#my-input', 'Vue Value', {
    triggerEvents: true, // Important for v-model binding
    animationSpeed: 80
  });
});
</script>
```

### Angular

```typescript
import { Component, OnInit } from '@angular/core';
import { TourEngine } from '@your-package/core';

@Component({
  selector: 'app-my-component',
  template: '<input id="my-input" [(ngModel)]="inputValue" type="text" />'
})
export class MyComponent implements OnInit {
  inputValue = '';
  private engine = new TourEngine();

  ngOnInit() {
    const inputFiller = this.engine.getInputFiller();
    
    inputFiller.fillInput('#my-input', 'Angular Value', {
      triggerEvents: true, // Important for two-way binding
      animationSpeed: 80
    });
  }
}
```

### Vanilla JavaScript

```javascript
import { TourEngine } from '@your-package/core';

const engine = new TourEngine();
const inputFiller = engine.getInputFiller();

// Fill input
await inputFiller.fillInput('#my-input', 'Vanilla JS Value', {
  animationSpeed: 80,
  triggerEvents: true
});

// Listen to input changes
document.getElementById('my-input').addEventListener('input', (e) => {
  console.log('Input value:', e.target.value);
});
```

## Supported Input Types

The InputFiller supports the following input types:

- `<input type="text">`
- `<input type="email">`
- `<input type="password">`
- `<input type="number">`
- `<input type="tel">`
- `<input type="url">`
- `<input type="search">`
- `<textarea>`
- Elements with `contenteditable="true"`

## Best Practices

1. **Animation Speed**: Use 50-100ms per character for natural typing. Faster speeds can feel rushed.

2. **Event Triggering**: Always set `triggerEvents: true` when working with frameworks to ensure state updates.

3. **Error Handling**: Always handle errors when using the API programmatically:

```typescript
try {
  await inputFiller.fillInput('#my-input', 'Value');
} catch (error) {
  console.error('Failed to fill input:', error);
}
```

4. **Duration**: Ensure caption duration is long enough for the typing animation. For a 10-character value with 80ms speed, you need at least 800ms.

5. **Focus Management**: Use `focus: true` to draw attention to the input being filled.

## Complete Example

```typescript
import { TourEngine } from '@your-package/core';

const engine = new TourEngine();
const inputFiller = engine.getInputFiller();
const eventBus = engine.getEventBus();

// Set up event listeners
eventBus.on('input:fill:start', (payload) => {
  console.log(`Filling ${payload.selector}...`);
});

eventBus.on('input:fill:complete', (payload) => {
  console.log(`Filled ${payload.selector} with "${payload.value}"`);
});

eventBus.on('input:fill:error', (payload) => {
  console.error(`Error: ${payload.error.message}`);
});

// Fill a single input
try {
  await inputFiller.fillInput('#username', 'john.doe', {
    animationSpeed: 80,
    triggerEvents: true,
    focus: true,
    clearFirst: true
  });
} catch (error) {
  console.error('Failed:', error);
}

// Fill multiple inputs
await inputFiller.fillMultiple([
  { selector: '#firstName', value: 'John' },
  { selector: '#lastName', value: 'Doe' },
  { selector: '#email', value: 'john@example.com' }
]);
```

