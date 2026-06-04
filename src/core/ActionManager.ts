import { EventBus } from './EventBus.js';
import { ToastManager } from './ToastManager.js';

/**
 * ActionManager handles interactive actions during tours:
 * - Button clicks
 * - API call simulation with result display
 * - Custom actions
 */
export class ActionManager {
  private eventBus: EventBus;
  private apiResultContainer: HTMLElement | null = null;
  private toastManager: ToastManager;

  constructor(eventBus: EventBus, toastManager?: ToastManager) {
    this.eventBus = eventBus;
    this.toastManager = toastManager || new ToastManager(eventBus);
    this.createAPIResultContainer();
  }

  /**
   * Create container for displaying API call results
   */
  private createAPIResultContainer(): void {
    if (typeof document === 'undefined') {
      return;
    }

    this.apiResultContainer = document.createElement('div');
    this.apiResultContainer.id = 'tour-api-result-container';
    this.apiResultContainer.style.position = 'fixed';
    this.apiResultContainer.style.top = '80px';
    this.apiResultContainer.style.right = '20px';
    this.apiResultContainer.style.maxWidth = '400px';
    this.apiResultContainer.style.padding = '16px';
    this.apiResultContainer.style.backgroundColor = 'rgba(16, 185, 129, 0.95)';
    this.apiResultContainer.style.color = '#ffffff';
    this.apiResultContainer.style.borderRadius = '8px';
    this.apiResultContainer.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
    this.apiResultContainer.style.zIndex = '10001';
    this.apiResultContainer.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    this.apiResultContainer.style.fontSize = '14px';
    this.apiResultContainer.style.display = 'none';
    this.apiResultContainer.style.pointerEvents = 'none';
    document.body.appendChild(this.apiResultContainer);
  }

  /**
   * Check if action management is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined';
  }

  /**
   * Create a ripple effect on an element
   * @param element - Element to add ripple effect to
   * @param x - X coordinate relative to element (optional, defaults to center)
   * @param y - Y coordinate relative to element (optional, defaults to center)
   */
  private createRippleEffect(element: HTMLElement, x?: number, y?: number): void {
    // Ensure element has relative positioning for ripple
    const originalPosition = window.getComputedStyle(element).position;
    const originalOverflow = window.getComputedStyle(element).overflow;
    if (originalPosition === 'static') {
      element.style.position = 'relative';
    }
    element.style.overflow = 'hidden';

    // Create ripple element
    const ripple = document.createElement('span');
    ripple.className = 'tour-ripple-effect';
    
    // Calculate ripple position (center if not specified)
    const rect = element.getBoundingClientRect();
    const rippleX = x !== undefined ? x : rect.width / 2;
    const rippleY = y !== undefined ? y : rect.height / 2;
    
    // Calculate ripple size - make it larger for prominence
    const size = Math.max(rect.width, rect.height) * 2.5;
    
    // Set ripple styles - more prominent
    ripple.style.position = 'absolute';
    ripple.style.borderRadius = '50%';
    ripple.style.background = 'rgba(59, 130, 246, 0.8)'; // Bright blue, more opaque
    ripple.style.border = '2px solid rgba(59, 130, 246, 1)'; // Solid border for visibility
    ripple.style.transform = 'scale(0)';
    ripple.style.animation = 'tour-ripple-animation 800ms cubic-bezier(0.4, 0, 0.2, 1)';
    ripple.style.left = `${rippleX - size / 2}px`;
    ripple.style.top = `${rippleY - size / 2}px`;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.pointerEvents = 'none';
    ripple.style.zIndex = '10000';
    ripple.style.boxShadow = '0 0 20px rgba(59, 130, 246, 0.6)'; // Glow effect
    
    // Add ripple to element
    element.appendChild(ripple);
    
    // Create a second ripple for more prominence (slightly delayed)
    setTimeout(() => {
      const ripple2 = document.createElement('span');
      ripple2.className = 'tour-ripple-effect';
      ripple2.style.position = 'absolute';
      ripple2.style.borderRadius = '50%';
      ripple2.style.background = 'rgba(255, 255, 255, 0.4)'; // White inner ripple
      ripple2.style.transform = 'scale(0)';
      ripple2.style.animation = 'tour-ripple-animation-inner 600ms cubic-bezier(0.4, 0, 0.2, 1)';
      ripple2.style.left = `${rippleX - size / 2}px`;
      ripple2.style.top = `${rippleY - size / 2}px`;
      ripple2.style.width = `${size}px`;
      ripple2.style.height = `${size}px`;
      ripple2.style.pointerEvents = 'none';
      ripple2.style.zIndex = '10001';
      element.appendChild(ripple2);
      
      setTimeout(() => {
        ripple2.remove();
      }, 600);
    }, 50);
    
    // Remove ripple after animation
    setTimeout(() => {
      ripple.remove();
      // Restore original position and overflow if they were changed
      if (originalPosition === 'static') {
        element.style.position = originalPosition;
      }
      element.style.overflow = originalOverflow;
    }, 800);
  }

  /**
   * Inject ripple animation CSS if not already present
   */
  private injectRippleStyles(): void {
    if (document.getElementById('tour-ripple-styles')) {
      return;
    }

    const style = document.createElement('style');
    style.id = 'tour-ripple-styles';
    style.textContent = `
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
      .tour-ripple-effect {
        pointer-events: none;
        position: absolute;
        border-radius: 50%;
        transform: scale(0);
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Click a button or element
   * @param selector - CSS selector for the element to click
   * @param options - Optional configuration
   * @returns Promise that resolves when click is complete
   */
  async clickElement(
    selector: string,
    options?: {
      delay?: number;
      triggerEvents?: boolean;
      waitAfter?: number;
      showRipple?: boolean;
    }
  ): Promise<void> {
    const element = document.querySelector(selector) as HTMLElement | null;

    if (!element) {
      const error = new Error(`Element not found: ${selector}`);
      this.eventBus.emit('action:click:error', { selector, error });
      throw error;
    }

    // Emit start event
    this.eventBus.emit('action:click:start', { selector });

    try {
      // Inject ripple styles if needed
      this.injectRippleStyles();

      // Scroll element into view
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await this.delay(options?.delay ?? 300);

      // Focus the element if it's focusable
      if (element instanceof HTMLButtonElement || 
          element instanceof HTMLAnchorElement ||
          element instanceof HTMLInputElement) {
        element.focus();
        await this.delay(100);
      }

      // Show ripple effect if enabled (default: true)
      if (options?.showRipple !== false) {
        const rect = element.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        this.createRippleEffect(element, centerX, centerY);
        // Small delay to show ripple before click
        await this.delay(50);
      }

      // Trigger mouse events for better compatibility
      if (options?.triggerEvents !== false) {
        const mouseDownEvent = new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          view: window,
        });
        element.dispatchEvent(mouseDownEvent);

        const mouseUpEvent = new MouseEvent('mouseup', {
          bubbles: true,
          cancelable: true,
          view: window,
        });
        element.dispatchEvent(mouseUpEvent);
      }

      // Perform the actual click
      // Intercept alert calls to show toast instead
      const originalAlert = window.alert;
      window.alert = (message: string) => {
        this.toastManager.show(String(message), { type: 'success', duration: 3000 });
      };
      
      try {
        if (element instanceof HTMLButtonElement || 
            element instanceof HTMLAnchorElement) {
          element.click();
        } else {
          // For other elements, trigger click event
          const clickEvent = new MouseEvent('click', {
            bubbles: true,
            cancelable: true,
            view: window,
          });
          element.dispatchEvent(clickEvent);
        }
      } finally {
        // Restore original alert
        window.alert = originalAlert;
      }

      // Wait after click if specified
      if (options?.waitAfter) {
        await this.delay(options.waitAfter);
      }

      // Emit complete event
      this.eventBus.emit('action:click:complete', { selector });
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.eventBus.emit('action:click:error', { selector, error: err });
      throw err;
    }
  }

  /**
   * Simulate an API call and display the result
   * @param config - API call configuration
   * @returns Promise that resolves with the result
   */
  async simulateAPICall(config: {
    name: string;
    url: string;
    method?: string;
    delay?: number;
    response?: any;
    displayDuration?: number;
  }): Promise<any> {
    const {
      name,
      url,
      method = 'GET',
      delay = 1000,
      response = { success: true, data: 'API call completed successfully' },
      displayDuration = 3000,
    } = config;

    // Emit start event
    this.eventBus.emit('action:api:start', { name, url, method });

    try {
      // Show loading state
      this.showAPIResult(name, 'Loading...', 'loading');

      // Simulate API delay
      await this.delay(delay);

      // Show result
      const resultText = typeof response === 'string' 
        ? response 
        : JSON.stringify(response, null, 2);

      this.showAPIResult(name, resultText, 'success');

      // Emit complete event
      this.eventBus.emit('action:api:complete', { name, url, method, response });

      // Hide result after display duration
      await this.delay(displayDuration);
      this.hideAPIResult();

      return response;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.showAPIResult(name, `Error: ${err.message}`, 'error');
      this.eventBus.emit('action:api:error', { name, url, method, error: err });
      
      await this.delay(displayDuration);
      this.hideAPIResult();
      
      throw err;
    }
  }

  /**
   * Show API result in the container
   */
  private showAPIResult(name: string, result: string, status: 'loading' | 'success' | 'error'): void {
    if (!this.apiResultContainer) {
      return;
    }

    const colors = {
      loading: 'rgba(59, 130, 246, 0.95)', // Blue
      success: 'rgba(16, 185, 129, 0.95)', // Green
      error: 'rgba(239, 68, 68, 0.95)', // Red
    };

    this.apiResultContainer.style.backgroundColor = colors[status];
    this.apiResultContainer.innerHTML = `
      <div style="font-weight: 600; margin-bottom: 8px;">${name}</div>
      <div style="font-size: 12px; opacity: 0.9; white-space: pre-wrap; word-break: break-word;">${result}</div>
    `;
    this.apiResultContainer.style.display = 'block';
  }

  /**
   * Hide API result container
   */
  private hideAPIResult(): void {
    if (this.apiResultContainer) {
      this.apiResultContainer.style.display = 'none';
    }
  }

  /**
   * Delay helper
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Clean up and remove containers
   */
  destroy(): void {
    if (this.apiResultContainer) {
      this.apiResultContainer.remove();
      this.apiResultContainer = null;
    }
  }
}

