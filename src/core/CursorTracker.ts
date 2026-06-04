import type { EventBus } from './EventBus.js';

/**
 * CursorTracker tracks mouse cursor position and highlights clicks.
 * Inspired by Captura's cursor tracking features.
 */
export class CursorTracker {
  private eventBus: EventBus;
  private cursorElement: HTMLElement | null = null;
  private clickElements: HTMLElement[] = [];
  private enabled: boolean = false;
  private cursorSize: number = 20;
  private clickHighlightDuration: number = 500;
  private mouseMoveHandler: ((e: MouseEvent) => void) | null = null;
  private clickHandler: ((e: MouseEvent) => void) | null = null;
  private showCursor: boolean = true;
  private showClicks: boolean = true;

  constructor(eventBus: EventBus, enabled: boolean = false) {
    this.eventBus = eventBus;
    this.enabled = enabled;
    
    if (this.enabled) {
      this.setup();
    }
  }

  /**
   * Check if cursor tracking is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof window !== 'undefined' && typeof document !== 'undefined';
  }

  /**
   * Set up cursor tracking
   */
  private setup(): void {
    if (!CursorTracker.isSupported()) {
      return;
    }

    this.createCursorElement();
    this.attachEventListeners();
  }

  /**
   * Create the cursor highlight element
   */
  private createCursorElement(): void {
    this.cursorElement = document.createElement('div');
    this.cursorElement.id = 'tour-cursor-tracker';
    this.cursorElement.style.position = 'fixed';
    this.cursorElement.style.width = `${this.cursorSize}px`;
    this.cursorElement.style.height = `${this.cursorSize}px`;
    this.cursorElement.style.borderRadius = '50%';
    this.cursorElement.style.border = '2px solid #3b82f6';
    this.cursorElement.style.backgroundColor = 'rgba(59, 130, 246, 0.2)';
    this.cursorElement.style.pointerEvents = 'none';
    this.cursorElement.style.zIndex = '10001';
    this.cursorElement.style.transform = 'translate(-50%, -50%)';
    this.cursorElement.style.transition = 'opacity 0.2s';
    this.cursorElement.style.display = 'none';
    document.body.appendChild(this.cursorElement);
  }

  /**
   * Attach mouse event listeners
   */
  private attachEventListeners(): void {
    this.mouseMoveHandler = (e: MouseEvent) => {
      if (this.showCursor && this.cursorElement) {
        this.cursorElement.style.left = `${e.clientX}px`;
        this.cursorElement.style.top = `${e.clientY}px`;
        this.cursorElement.style.display = 'block';
      }
    };

    this.clickHandler = (e: MouseEvent) => {
      if (this.showClicks) {
        this.highlightClick(e.clientX, e.clientY);
      }
      this.eventBus.emit('cursor:click', {
        x: e.clientX,
        y: e.clientY,
        button: e.button,
      });
    };

    document.addEventListener('mousemove', this.mouseMoveHandler);
    document.addEventListener('click', this.clickHandler);
  }

  /**
   * Highlight a click at the specified position
   * @param x - X coordinate
   * @param y - Y coordinate
   */
  private highlightClick(x: number, y: number): void {
    const clickElement = document.createElement('div');
    clickElement.style.position = 'fixed';
    clickElement.style.left = `${x}px`;
    clickElement.style.top = `${y}px`;
    clickElement.style.width = '30px';
    clickElement.style.height = '30px';
    clickElement.style.borderRadius = '50%';
    clickElement.style.border = '3px solid #10b981';
    clickElement.style.backgroundColor = 'rgba(16, 185, 129, 0.3)';
    clickElement.style.pointerEvents = 'none';
    clickElement.style.zIndex = '10001';
    clickElement.style.transform = 'translate(-50%, -50%)';
    clickElement.style.animation = 'tour-click-pulse 0.5s ease-out';
    
    // Add animation keyframes if not already added
    if (!document.getElementById('tour-cursor-styles')) {
      const style = document.createElement('style');
      style.id = 'tour-cursor-styles';
      style.textContent = `
        @keyframes tour-click-pulse {
          0% {
            transform: translate(-50%, -50%) scale(0.5);
            opacity: 1;
          }
          100% {
            transform: translate(-50%, -50%) scale(2);
            opacity: 0;
          }
        }
      `;
      document.head.appendChild(style);
    }
    
    document.body.appendChild(clickElement);
    this.clickElements.push(clickElement);

    // Remove after animation completes
    setTimeout(() => {
      clickElement.remove();
      const index = this.clickElements.indexOf(clickElement);
      if (index > -1) {
        this.clickElements.splice(index, 1);
      }
    }, this.clickHighlightDuration);
  }

  /**
   * Enable cursor tracking
   */
  enable(): void {
    if (this.enabled) {
      return;
    }
    this.enabled = true;
    this.setup();
  }

  /**
   * Disable cursor tracking
   */
  disable(): void {
    if (!this.enabled) {
      return;
    }
    this.enabled = false;
    this.cleanup();
  }

  /**
   * Show or hide cursor highlight
   * @param show - Whether to show cursor
   */
  setShowCursor(show: boolean): void {
    this.showCursor = show;
    if (this.cursorElement) {
      this.cursorElement.style.display = show ? 'block' : 'none';
    }
  }

  /**
   * Show or hide click highlights
   * @param show - Whether to show clicks
   */
  setShowClicks(show: boolean): void {
    this.showClicks = show;
  }

  /**
   * Set cursor size
   * @param size - Size in pixels
   */
  setCursorSize(size: number): void {
    this.cursorSize = Math.max(10, Math.min(50, size));
    if (this.cursorElement) {
      this.cursorElement.style.width = `${this.cursorSize}px`;
      this.cursorElement.style.height = `${this.cursorSize}px`;
    }
  }

  /**
   * Set click highlight duration
   * @param duration - Duration in milliseconds
   */
  setClickHighlightDuration(duration: number): void {
    this.clickHighlightDuration = Math.max(100, Math.min(2000, duration));
  }

  /**
   * Check if cursor tracking is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Clean up resources
   */
  private cleanup(): void {
    if (this.mouseMoveHandler) {
      document.removeEventListener('mousemove', this.mouseMoveHandler);
      this.mouseMoveHandler = null;
    }
    if (this.clickHandler) {
      document.removeEventListener('click', this.clickHandler);
      this.clickHandler = null;
    }
    if (this.cursorElement) {
      this.cursorElement.remove();
      this.cursorElement = null;
    }
    this.clickElements.forEach(el => el.remove());
    this.clickElements = [];
  }

  /**
   * Destroy the cursor tracker
   */
  destroy(): void {
    this.disable();
    const style = document.getElementById('tour-cursor-styles');
    if (style) {
      style.remove();
    }
  }
}

