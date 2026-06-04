import type { EventBus } from './EventBus.js';

/**
 * ZoomManager provides zoom functionality to focus on specific areas.
 * Inspired by Screenity's zoom feature.
 */
export class ZoomManager {
  private eventBus: EventBus;
  private overlay: HTMLElement | null = null;
  private zoomLevel: number = 1.5;
  private enabled: boolean = false;
  private animationDuration: number = 300;

  constructor(eventBus: EventBus, enabled: boolean = false) {
    this.eventBus = eventBus;
    this.enabled = enabled;
  }

  /**
   * Check if zoom is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined' && typeof window !== 'undefined';
  }

  /**
   * Zoom into a specific element
   * @param selector - CSS selector for the element to zoom
   * @param level - Zoom level (default: 1.5)
   */
  zoomToElement(selector: string, level?: number): void {
    if (!this.enabled || !ZoomManager.isSupported()) {
      return;
    }

    const element = document.querySelector(selector) as HTMLElement;
    if (!element) {
      console.warn(`Element not found for zoom: ${selector}`);
      return;
    }

    this.zoomLevel = level ?? this.zoomLevel;
    this.createZoomOverlay(element);
    
    this.eventBus.emit('zoom:start', {
      selector,
      level: this.zoomLevel,
    });
  }

  /**
   * Create zoom overlay
   */
  private createZoomOverlay(element: HTMLElement): void {
    this.clear();

    const rect = element.getBoundingClientRect();

    // Create overlay
    this.overlay = document.createElement('div');
    this.overlay.id = 'tour-zoom-overlay';
    this.overlay.style.position = 'fixed';
    this.overlay.style.top = '0';
    this.overlay.style.left = '0';
    this.overlay.style.width = '100%';
    this.overlay.style.height = '100%';
    this.overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
    this.overlay.style.zIndex = '10003';
    this.overlay.style.pointerEvents = 'none';
    this.overlay.style.transition = `opacity ${this.animationDuration}ms`;
    
    // Create zoomed content container
    const zoomContainer = document.createElement('div');
    zoomContainer.style.position = 'absolute';
    zoomContainer.style.top = '50%';
    zoomContainer.style.left = '50%';
    zoomContainer.style.transform = `translate(-50%, -50%) scale(${this.zoomLevel})`;
    zoomContainer.style.transformOrigin = 'center center';
    zoomContainer.style.transition = `transform ${this.animationDuration}ms`;
    zoomContainer.style.width = `${rect.width}px`;
    zoomContainer.style.height = `${rect.height}px`;
    zoomContainer.style.border = '3px solid #3b82f6';
    zoomContainer.style.borderRadius = '8px';
    zoomContainer.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.5)';
    zoomContainer.style.backgroundColor = '#ffffff';
    zoomContainer.style.overflow = 'hidden';
    
    // Clone and position the element
    const cloned = element.cloneNode(true) as HTMLElement;
    cloned.style.position = 'absolute';
    cloned.style.top = '0';
    cloned.style.left = '0';
    cloned.style.width = `${rect.width}px`;
    cloned.style.height = `${rect.height}px`;
    cloned.style.margin = '0';
    cloned.style.transform = `translate(${-rect.left + (window.innerWidth - rect.width) / 2}px, ${-rect.top + (window.innerHeight - rect.height) / 2}px)`;
    
    zoomContainer.appendChild(cloned);
    this.overlay.appendChild(zoomContainer);
    document.body.appendChild(this.overlay);

    // Animate in
    requestAnimationFrame(() => {
      if (this.overlay) {
        this.overlay.style.opacity = '1';
      }
    });
  }

  /**
   * Clear zoom overlay
   */
  clear(): void {
    if (this.overlay) {
      this.overlay.style.opacity = '0';
      setTimeout(() => {
        if (this.overlay) {
          this.overlay.remove();
          this.overlay = null;
        }
      }, this.animationDuration);
    }
  }

  /**
   * Set zoom level
   * @param level - Zoom level (1.0 to 5.0)
   */
  setZoomLevel(level: number): void {
    this.zoomLevel = Math.max(1.0, Math.min(5.0, level));
  }

  /**
   * Enable or disable zoom
   * @param enabled - Whether to enable
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clear();
    }
  }

  /**
   * Check if zoom is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Destroy the zoom manager
   */
  destroy(): void {
    this.clear();
  }
}

