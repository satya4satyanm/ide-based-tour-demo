# Framework Integration Guide

The tour runtime is **framework-agnostic** and works with React, Angular, Vue, Svelte, and any other JavaScript framework. This guide explains how to integrate it and important considerations.

## Why It Works Everywhere

The tour runtime uses only **browser APIs** and operates on the **actual DOM**, not framework abstractions:

- ✅ Uses `document.querySelector()` - works with any rendered DOM
- ✅ Uses `document.createElement()` - standard DOM API
- ✅ Uses `history.pushState()` - works with all routers
- ✅ Uses native browser events - framework-independent
- ✅ No framework dependencies - pure TypeScript/JavaScript

## Key Principles

### 1. **Selectors Target Rendered DOM**

All frameworks render components to real DOM elements. The tour runtime queries the actual DOM, so it works regardless of the framework:

```typescript
// React component
<button id="my-button">Click me</button>

// Angular component
<button id="my-button">Click me</button>

// Vue component
<button id="my-button">Click me</button>

// All can be selected with:
targetSelector: '#my-button'
```

### 2. **Use Stable Selectors**

**✅ Good:**
- `id` attributes: `#my-button`
- `data-*` attributes: `[data-testid="submit"]`
- Stable class names: `.primary-button`

**❌ Avoid:**
- Auto-generated class names (React/Vue scoped styles)
- Dynamic IDs that change on re-render
- Selectors that depend on DOM structure

### 3. **Wait for Components to Render**

If using route-based navigation, ensure elements exist before starting the tour:

```typescript
{
  id: 'module-1',
  name: 'Dashboard',
  route: '/dashboard',
  waitForSelector: '#dashboard-content', // Wait for this element
  waitTimeout: 5000, // Max wait time
  captions: [...]
}
```

## React Integration

### Basic Example

```tsx
import { useEffect, useRef } from 'react';
import { TourEngine } from '@your-package/tour-runtime';

function MyComponent() {
  const engineRef = useRef<TourEngine | null>(null);

  useEffect(() => {
    const engine = new TourEngine();
    engineRef.current = engine;
    
    engine.initialize({
      id: 'my-tour',
      name: 'My Tour',
      version: '1.0.0',
      modules: [{
        id: 'module-1',
        name: 'Welcome',
        captions: [{
          id: 'caption-1',
          text: 'Welcome!',
          targetSelector: '#my-button', // React renders this to DOM
          duration: 2000,
          approved: true
        }]
      }]
    });

    return () => engine.stop();
  }, []);

  return <button id="my-button">Click me</button>;
}
```

### With React Router

```tsx
import { useNavigate } from 'react-router-dom';
import { TourEngine } from '@your-package/tour-runtime';

// The Navigator uses history.pushState which works with React Router
const tourConfig = {
  modules: [{
    id: 'module-1',
    name: 'Dashboard',
    route: '/dashboard', // React Router handles this
    waitForSelector: '#dashboard-content',
    captions: [...]
  }]
};
```

## Angular Integration

### Component Example

```typescript
import { Component, OnInit, OnDestroy } from '@angular/core';
import { TourEngine } from '@your-package/tour-runtime';

@Component({
  selector: 'app-tour',
  template: `
    <button id="my-button">Click me</button>
  `
})
export class TourComponent implements OnInit, OnDestroy {
  private engine: TourEngine | null = null;

  ngOnInit() {
    this.engine = new TourEngine();
    this.engine.initialize({
      id: 'angular-tour',
      name: 'Angular Tour',
      version: '1.0.0',
      modules: [{
        id: 'module-1',
        name: 'Welcome',
        captions: [{
          id: 'caption-1',
          text: 'Welcome!',
          targetSelector: '#my-button',
          duration: 2000,
          approved: true
        }]
      }]
    });
  }

  ngOnDestroy() {
    this.engine?.stop();
  }
}
```

### Service Example

```typescript
import { Injectable } from '@angular/core';
import { TourEngine } from '@your-package/tour-runtime';

@Injectable({ providedIn: 'root' })
export class TourService {
  private engine: TourEngine | null = null;

  initialize(config: TourConfig) {
    this.engine = new TourEngine();
    this.engine.initialize(config);
    return this.engine;
  }

  start() { this.engine?.start(); }
  stop() { this.engine?.stop(); }
}
```

### With Angular Router

```typescript
// The Navigator works with Angular Router
const tourConfig = {
  modules: [{
    id: 'module-1',
    route: '/dashboard', // Angular Router handles this
    waitForSelector: '#dashboard-content',
    captions: [...]
  }]
};
```

## Important Note About Angular CDN Demo

⚠️ **The Angular CDN demo may not work** due to:
- Angular's large bundle size and complex dependencies
- CDN loading issues and network restrictions
- Angular is designed for build tools, not CDN loading

**For Angular, use Angular CLI:**
```bash
ng new my-app
# Then integrate tour runtime as shown in examples above
```

The tour runtime works perfectly with Angular when used in a proper Angular CLI project. The CDN demo limitation is not a tour runtime issue - it's an Angular CDN loading issue.

## Vue Integration

### Composition API Example

```vue
<template>
  <button id="my-button">Click me</button>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import { TourEngine } from '@your-package/tour-runtime';

let engine: TourEngine | null = null;

onMounted(() => {
  engine = new TourEngine();
  engine.initialize({
    id: 'vue-tour',
    name: 'Vue Tour',
    version: '1.0.0',
    modules: [{
      id: 'module-1',
      name: 'Welcome',
      captions: [{
        id: 'caption-1',
        text: 'Welcome!',
        targetSelector: '#my-button',
        duration: 2000,
        approved: true
      }]
    }]
  });
});

onUnmounted(() => {
  engine?.stop();
});
</script>
```

### Options API Example

```vue
<script>
import { TourEngine } from '@your-package/tour-runtime';

export default {
  data() {
    return {
      engine: null
    };
  },
  mounted() {
    this.engine = new TourEngine();
    this.engine.initialize({ /* config */ });
  },
  beforeUnmount() {
    this.engine?.stop();
  }
};
</script>
```

## Important Considerations

### 1. **Element Existence**

Ensure elements exist when the tour tries to highlight them:

```typescript
// ✅ Good: Wait for element
{
  route: '/dashboard',
  waitForSelector: '#dashboard-content',
  captions: [{
    targetSelector: '#dashboard-content', // Element exists after navigation
    ...
  }]
}

// ❌ Bad: Element might not exist
{
  captions: [{
    targetSelector: '#not-yet-rendered', // Might fail
    ...
  }]
}
```

### 2. **Dynamic Content**

For dynamically rendered content, use `waitForSelector`:

```typescript
{
  id: 'module-1',
  name: 'Dynamic Content',
  waitForSelector: '#dynamic-content', // Wait for this
  waitTimeout: 5000,
  captions: [{
    targetSelector: '#dynamic-content',
    ...
  }]
}
```

### 3. **Shadow DOM**

If using Shadow DOM, selectors need to target elements inside shadow roots. The current implementation queries the main document. For Shadow DOM support, you may need to extend the Highlighter class.

### 4. **CSS-in-JS / Scoped Styles**

The tour runtime adds its own styles. If your framework uses scoped styles, ensure there are no conflicts:

```typescript
// The UI renderer uses fixed positioning and high z-index
// It shouldn't conflict with scoped styles
```

### 5. **Server-Side Rendering (SSR)**

For SSR (Next.js, Nuxt, etc.), initialize the tour only on the client:

```typescript
useEffect(() => {
  // Only runs on client
  const engine = new TourEngine();
  // ...
}, []);
```

## Custom UI Rendering

If you want to use your framework's components instead of the default UI renderer:

```typescript
// Disable default UI
const engine = new TourEngine(eventBus, false);

// Listen to events and render with your framework
engine.getEventBus().on('caption:show', (payload) => {
  // Render caption using React/Angular/Vue component
  renderCaption(payload.caption);
});
```

## Router Compatibility

The `Navigator` class uses `history.pushState()` which works with:

- ✅ React Router
- ✅ Angular Router
- ✅ Vue Router
- ✅ Next.js Router
- ✅ Nuxt Router
- ✅ Any router using browser history API

For hash-based routing, you may need to customize the Navigator.

## TypeScript Support

Full TypeScript support is available:

```typescript
import { TourEngine, TourConfig, TourModule, Caption } from '@your-package/tour-runtime';

const config: TourConfig = {
  // Fully typed
};
```

## Summary

✅ **Works with:** React, Angular, Vue, Svelte, vanilla JS, and any framework  
✅ **Uses:** Only browser APIs, no framework dependencies  
✅ **Requires:** Stable CSS selectors targeting rendered DOM elements  
✅ **Compatible:** With all major routers using browser history API  

The tour runtime is truly framework-agnostic and will work the same way across all JavaScript frameworks!

