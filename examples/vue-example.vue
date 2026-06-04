<template>
  <div>
    <button id="action-button" @click="startTour">
      Start Tour
    </button>
    <!-- Other Vue components -->
  </div>
</template>

<script setup lang="ts">
/**
 * Vue Integration Example
 * 
 * The tour runtime works with Vue because it operates on the actual DOM.
 * Use stable selectors (data attributes, IDs) that Vue renders.
 */

import { onMounted, onUnmounted, ref } from 'vue';
import { TourEngine } from '../src/core/index.js';
import type { TourConfig } from '../src/core/index.js';

const engine = ref<TourEngine | null>(null);

onMounted(() => {
  // Initialize tour engine
  engine.value = new TourEngine();

  // Tour configuration
  const tourConfig: TourConfig = {
    id: 'vue-tour',
    name: 'Vue Component Tour',
    version: '1.0.0',
    settings: {
      ui: {
        cssVariables: {
          '--tour-caption-bg': 'rgba(17, 24, 39, 0.92)',
          '--tour-caption-color': '#ffffff',
          '--tour-module-bg': 'rgba(37, 99, 235, 0.92)',
          '--tour-module-color': '#ffffff',
        },
        watermark: {
          enabled: true,
          text: 'Generated with IDE Tour Demo',
          position: 'bottom-right',
          opacity: 0.75,
        }
      }
    },
    modules: [
      {
        id: 'module-1',
        name: 'Welcome',
        captions: [
          {
            id: 'caption-1',
            text: 'Welcome to our Vue app!',
            duration: 2000,
            approved: true,
            approvedBy: 'admin@example.com',
            approvedAt: new Date().toISOString()
          },
          {
            id: 'caption-2',
            text: 'This button triggers an action.',
            targetSelector: '#action-button',
            duration: 3000,
            approved: true,
            approvedBy: 'admin@example.com',
            approvedAt: new Date().toISOString()
          }
        ]
      }
    ]
  };

  engine.value.initialize(tourConfig);

  // Optional: Listen to events
  engine.value.getEventBus().on('tour:complete', () => {
    console.log('Tour completed!');
  });
});

const startTour = () => {
  engine.value?.start();
};

onUnmounted(() => {
  // Cleanup
  engine.value?.stop();
});
</script>

