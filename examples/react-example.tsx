/**
 * React Integration Example
 * 
 * The tour runtime works seamlessly with React because it operates on the actual DOM,
 * not React's virtual DOM. React components render to real DOM elements that can be
 * selected using CSS selectors.
 */

import React, { useEffect, useRef } from 'react';
import { TourEngine } from '../src/core/index.js';
import type { TourConfig } from '../src/core/index.js';

export function TourExample() {
  const engineRef = useRef<TourEngine | null>(null);

  useEffect(() => {
    // Initialize tour engine
    const engine = new TourEngine();
    engineRef.current = engine;

    // Tour configuration
    const tourConfig: TourConfig = {
      id: 'react-tour',
      name: 'React Component Tour',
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
              text: 'Welcome to our React app!',
              duration: 2000,
              approved: true,
              approvedBy: 'admin@example.com',
              approvedAt: new Date().toISOString()
            },
            {
              id: 'caption-2',
              text: 'This button triggers an action.',
              targetSelector: '#action-button', // Use data-testid or stable IDs
              duration: 3000,
              approved: true,
              approvedBy: 'admin@example.com',
              approvedAt: new Date().toISOString()
            }
          ]
        }
      ]
    };

    engine.initialize(tourConfig);

    // Optional: Listen to events
    engine.getEventBus().on('tour:complete', () => {
      console.log('Tour completed!');
    });

    // Cleanup on unmount
    return () => {
      engine.stop();
    };
  }, []);

  const startTour = () => {
    engineRef.current?.start();
  };

  return (
    <div>
      <button id="action-button" onClick={startTour}>
        Start Tour
      </button>
      {/* Other React components */}
    </div>
  );
}

/**
 * React Hook Example
 */
export function useTour(config: TourConfig) {
  const engineRef = useRef<TourEngine | null>(null);

  useEffect(() => {
    const engine = new TourEngine();
    engineRef.current = engine;
    engine.initialize(config);

    return () => {
      engine.stop();
    };
  }, [config]);

  return {
    start: () => engineRef.current?.start(),
    pause: () => engineRef.current?.pause(),
    resume: () => engineRef.current?.resume(),
    stop: () => engineRef.current?.stop(),
    getState: () => engineRef.current?.getState(),
  };
}

