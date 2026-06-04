/**
 * Angular Integration Example
 * 
 * The tour runtime works with Angular because it operates on the actual DOM.
 * Use stable selectors (data attributes, IDs) that Angular renders.
 */

import { Component, OnInit, OnDestroy } from '@angular/core';
import { TourEngine } from '../src/core/index.js';
import type { TourConfig } from '../src/core/index.js';

@Component({
  selector: 'app-tour-example',
  template: `
    <div>
      <button id="action-button" (click)="startTour()">
        Start Tour
      </button>
      <!-- Other Angular components -->
    </div>
  `
})
export class TourExampleComponent implements OnInit, OnDestroy {
  private engine: TourEngine | null = null;

  ngOnInit() {
    // Initialize tour engine
    this.engine = new TourEngine();

    // Tour configuration
    const tourConfig: TourConfig = {
      id: 'angular-tour',
      name: 'Angular Component Tour',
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
              text: 'Welcome to our Angular app!',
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

    this.engine.initialize(tourConfig);

    // Optional: Listen to events
    this.engine.getEventBus().on('tour:complete', () => {
      console.log('Tour completed!');
    });
  }

  startTour() {
    this.engine?.start();
  }

  ngOnDestroy() {
    // Cleanup
    this.engine?.stop();
  }
}

/**
 * Angular Service Example
 */
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TourService {
  private engine: TourEngine | null = null;

  initialize(config: TourConfig) {
    this.engine = new TourEngine();
    this.engine.initialize(config);
    return this.engine;
  }

  start() {
    this.engine?.start();
  }

  stop() {
    this.engine?.stop();
  }
}

