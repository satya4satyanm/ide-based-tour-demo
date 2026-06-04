import { EventBus } from './EventBus.js';

/**
 * TextReader reads text content from DOM elements based on selectors.
 * Used to dynamically read and display element text as captions.
 */
export class TextReader {
  private eventBus: EventBus;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  /**
   * Check if text reading is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined';
  }

  /**
   * Read text from an element
   * @param selector - CSS selector for the element
   * @param options - Reading options
   * @returns Promise that resolves with the text content
   */
  async readText(
    selector: string,
    options?: {
      includeChildren?: boolean;
      trim?: boolean;
      waitForElement?: boolean;
      timeout?: number;
    }
  ): Promise<string> {
    const {
      includeChildren = true,
      trim = true,
      waitForElement = false,
      timeout = 5000,
    } = options || {};

    // Wait for element if requested
    if (waitForElement) {
      await this.waitForElement(selector, timeout);
    }

    const element = document.querySelector(selector) as HTMLElement | null;

    if (!element) {
      const error = new Error(`Element not found: ${selector}`);
      this.eventBus.emit('text:read:error', { selector, error });
      throw error;
    }

    // Emit start event
    this.eventBus.emit('text:read:start', { selector });

    try {
      let text: string;

      if (includeChildren) {
        // Get all text content including children
        text = element.textContent || element.innerText || '';
      } else {
        // Get only direct text content (no children)
        text = Array.from(element.childNodes)
          .filter(node => node.nodeType === Node.TEXT_NODE)
          .map(node => node.textContent || '')
          .join('');
      }

      if (trim) {
        text = text.trim();
      }

      // Clean up whitespace (multiple spaces/newlines to single)
      text = text.replace(/\s+/g, ' ').trim();

      // Emit complete event
      this.eventBus.emit('text:read:complete', { selector, text });

      return text;
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.eventBus.emit('text:read:error', { selector, error: err });
      throw err;
    }
  }

  /**
   * Read text from multiple elements
   * @param selectors - Array of CSS selectors
   * @param options - Reading options
   * @returns Promise that resolves with array of text content
   */
  async readMultiple(
    selectors: string[],
    options?: {
      includeChildren?: boolean;
      trim?: boolean;
      waitForElement?: boolean;
      timeout?: number;
    }
  ): Promise<string[]> {
    const results = await Promise.all(
      selectors.map(selector => this.readText(selector, options))
    );
    return results;
  }

  /**
   * Wait for an element to appear in the DOM
   * @param selector - CSS selector
   * @param timeout - Maximum wait time in milliseconds
   * @returns Promise that resolves when element is found
   */
  private waitForElement(selector: string, timeout: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve();
        return;
      }

      const observer = new MutationObserver(() => {
        const element = document.querySelector(selector);
        if (element) {
          observer.disconnect();
          resolve();
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Element not found within timeout: ${selector}`));
      }, timeout);
    });
  }
}

