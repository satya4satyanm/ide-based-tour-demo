import type { EventBus } from './EventBus.js';

/**
 * BlurManager provides functionality to blur sensitive content.
 * Inspired by Screenity's blur feature.
 */
export class BlurManager {
  private eventBus: EventBus;
  private blurredElements: Map<string, HTMLElement> = new Map();
  private enabled: boolean = false;
  private blurIntensity: number = 10;

  constructor(eventBus: EventBus, enabled: boolean = false) {
    this.eventBus = eventBus;
    this.enabled = enabled;
  }

  /**
   * Check if blur is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined' && typeof CSS !== 'undefined' && CSS.supports('filter', 'blur(1px)');
  }

  /**
   * Blur an element by selector
   * @param selector - CSS selector for the element to blur
   * @param intensity - Blur intensity in pixels (default: 10)
   */
  blurElement(selector: string, intensity?: number): void {
    if (!this.enabled || !BlurManager.isSupported()) {
      return;
    }

    const elements = document.querySelectorAll(selector);
    elements.forEach((element, index) => {
      const htmlElement = element as HTMLElement;
      const blurId = `${selector}-${index}`;
      
      // Skip if already blurred
      if (this.blurredElements.has(blurId)) {
        return;
      }

      const blurValue = intensity ?? this.blurIntensity;
      
      // Apply blur
      htmlElement.style.filter = `blur(${blurValue}px)`;
      htmlElement.style.transition = 'filter 0.3s ease';
      htmlElement.style.userSelect = 'none';
      htmlElement.style.pointerEvents = 'none';
      
      // Store reference
      this.blurredElements.set(blurId, htmlElement);
      
      this.eventBus.emit('blur:applied', {
        selector,
        blurId,
        intensity: blurValue,
      });
    });
  }

  /**
   * Unblur an element by selector
   * @param selector - CSS selector for the element to unblur
   */
  unblurElement(selector: string): void {
    const elements = document.querySelectorAll(selector);
    elements.forEach((_element, index) => {
      const blurId = `${selector}-${index}`;
      const htmlElement = this.blurredElements.get(blurId);
      
      if (htmlElement) {
        htmlElement.style.filter = '';
        htmlElement.style.userSelect = '';
        htmlElement.style.pointerEvents = '';
        this.blurredElements.delete(blurId);
        
        this.eventBus.emit('blur:removed', {
          selector,
          blurId,
        });
      }
    });
  }

  /**
   * Clear all blurs
   */
  clearAll(): void {
    this.blurredElements.forEach((element) => {
      element.style.filter = '';
      element.style.userSelect = '';
      element.style.pointerEvents = '';
    });
    this.blurredElements.clear();
    this.eventBus.emit('blur:cleared', {});
  }

  /**
   * Set blur intensity
   * @param intensity - Blur intensity in pixels (1-50)
   */
  setBlurIntensity(intensity: number): void {
    this.blurIntensity = Math.max(1, Math.min(50, intensity));
    
    // Update all existing blurs
    this.blurredElements.forEach((element) => {
      element.style.filter = `blur(${this.blurIntensity}px)`;
    });
  }

  /**
   * Enable or disable blur manager
   * @param enabled - Whether to enable
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clearAll();
    }
  }

  /**
   * Check if blur is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Get blurred elements count
   * @returns Number of blurred elements
   */
  getBlurredCount(): number {
    return this.blurredElements.size;
  }

  /**
   * Destroy the blur manager
   */
  destroy(): void {
    this.clearAll();
  }
}

