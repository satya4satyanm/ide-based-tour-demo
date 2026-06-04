import { EventBus } from './EventBus.js';

/**
 * InputFiller handles filling input fields during tours with animation and event triggering.
 * Supports text inputs, textareas, and contenteditable elements.
 */
export class InputFiller {
  private eventBus: EventBus;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  /**
   * Check if input filling is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined';
  }

  /**
   * Fill an input field with animated typing effect
   * @param selector - CSS selector for the input field
   * @param value - Value to fill
   * @param options - Optional configuration
   * @returns Promise that resolves when filling is complete
   */
  async fillInput(
    selector: string,
    value: string,
    options?: {
      animationSpeed?: number;
      triggerEvents?: boolean;
      focus?: boolean;
      clearFirst?: boolean;
    }
  ): Promise<void> {
    const element = document.querySelector(selector) as HTMLInputElement | HTMLTextAreaElement | HTMLElement | null;

    if (!element) {
      const error = new Error(`Input element not found: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }

    // Determine if it's a contenteditable element
    const isContentEditable = element.hasAttribute('contenteditable') && 
                              element.getAttribute('contenteditable') !== 'false';

    // Check if it's a standard input/textarea
    const isInput = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
    const isEditable = isInput || isContentEditable;

    if (!isEditable) {
      const error = new Error(`Element is not an editable input field: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }

    // Emit start event
    this.eventBus.emit('input:fill:start', { selector, value });

    try {
      // Focus the element if requested
      if (options?.focus !== false) {
        element.focus();
        // Small delay to ensure focus is applied
        await this.delay(50);
      }

      // Clear the input if requested
      if (options?.clearFirst) {
        if (isInput) {
          (element as HTMLInputElement | HTMLTextAreaElement).value = '';
        } else {
          element.textContent = '';
        }
        
        // Trigger events for clearing
        if (options?.triggerEvents !== false) {
          this.triggerInputEvents(element, '');
        }
      }

      // Get animation speed (default: 50ms per character)
      const animationSpeed = options?.animationSpeed ?? 50;

      // Fill with animation
      await this.animateTyping(element, value, animationSpeed, options?.triggerEvents !== false);

      // Emit complete event
      this.eventBus.emit('input:fill:complete', { selector, value });
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      this.eventBus.emit('input:fill:error', { selector, error: err });
      throw err;
    }
  }

  /**
   * Animate typing into an input field
   * @param element - The input element
   * @param value - Value to type
   * @param speed - Speed in milliseconds per character
   * @param triggerEvents - Whether to trigger input events
   */
  private async animateTyping(
    element: HTMLInputElement | HTMLTextAreaElement | HTMLElement,
    value: string,
    speed: number,
    triggerEvents: boolean
  ): Promise<void> {
    const isInput = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
    const currentValue = isInput 
      ? (element as HTMLInputElement | HTMLTextAreaElement).value 
      : element.textContent || '';

    for (let i = 0; i < value.length; i++) {
      const newValue = currentValue + value.substring(0, i + 1);

      if (isInput) {
        (element as HTMLInputElement | HTMLTextAreaElement).value = newValue;
      } else {
        element.textContent = newValue;
      }

      // Trigger input event for each character if requested
      if (triggerEvents) {
        this.triggerInputEvents(element, newValue);
      }

      // Wait before typing next character
      if (i < value.length - 1) {
        await this.delay(speed);
      }
    }

    // Ensure final value is set and trigger final events
    if (isInput) {
      (element as HTMLInputElement | HTMLTextAreaElement).value = value;
    } else {
      element.textContent = value;
    }

    if (triggerEvents) {
      this.triggerInputEvents(element, value);
    }
  }

  /**
   * Trigger input events on an element
   * Supports React, Vue, Angular, and vanilla JS
   * @param element - The element to trigger events on
   * @param value - The current value
   */
  private triggerInputEvents(element: HTMLElement, value: string): void {
    const isInput = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

    if (isInput) {
      const inputElement = element as HTMLInputElement | HTMLTextAreaElement;
      
      // Method 1: Use native value setter (works with React)
      // This bypasses React's synthetic event system and directly updates the value
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement?.prototype || {},
        'value'
      )?.set;

      if (nativeInputValueSetter) {
        nativeInputValueSetter.call(inputElement, value);
      }

      // Method 2: Create and dispatch input event (works with Vue, Angular, vanilla JS)
      // Use InputEvent for better compatibility
      let inputEvent: Event;
      if (typeof InputEvent !== 'undefined') {
        inputEvent = new InputEvent('input', {
          bubbles: true,
          cancelable: true,
          data: value,
          inputType: 'insertText',
        });
      } else {
        inputEvent = new Event('input', {
          bubbles: true,
          cancelable: true,
        });
      }
      inputElement.dispatchEvent(inputEvent);

      // Method 3: Dispatch change event (for form validation, etc.)
      const changeEvent = new Event('change', {
        bubbles: true,
        cancelable: true,
      });
      inputElement.dispatchEvent(changeEvent);

      // Method 4: For React - trigger focus/blur to ensure state updates
      // Some React components need these events to properly update
      const focusEvent = new FocusEvent('focus', {
        bubbles: true,
        cancelable: true,
      });
      inputElement.dispatchEvent(focusEvent);

      // Method 5: Dispatch keydown/keyup events for better compatibility
      // Some frameworks listen to these events
      const keydownEvent = new KeyboardEvent('keydown', {
        bubbles: true,
        cancelable: true,
        key: value[value.length - 1] || '',
        code: 'Key' + (value[value.length - 1] || '').toUpperCase(),
      });
      inputElement.dispatchEvent(keydownEvent);

      const keyupEvent = new KeyboardEvent('keyup', {
        bubbles: true,
        cancelable: true,
        key: value[value.length - 1] || '',
        code: 'Key' + (value[value.length - 1] || '').toUpperCase(),
      });
      inputElement.dispatchEvent(keyupEvent);
    } else {
      // For contenteditable elements
      const inputEvent = new Event('input', {
        bubbles: true,
        cancelable: true,
      });
      element.dispatchEvent(inputEvent);

      const changeEvent = new Event('change', {
        bubbles: true,
        cancelable: true,
      });
      element.dispatchEvent(changeEvent);
    }
  }

  /**
   * Delay helper
   * @param ms - Milliseconds to delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Set a &lt;select&gt; option by value or index
   */
  async fillSelect(
    selector: string,
    options: { value?: string; index?: number; triggerEvents?: boolean }
  ): Promise<void> {
    const el = document.querySelector(selector) as HTMLSelectElement | null;
    if (!el) {
      const error = new Error(`Select element not found: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }
    if (el.tagName !== 'SELECT') {
      const error = new Error(`Element is not a select: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }

    const trigger = options.triggerEvents !== false;
    if (options.value != null) {
      el.value = options.value;
    } else if (typeof options.index === 'number') {
      const opts = el.options;
      if (options.index < 0 || options.index >= opts.length) {
        const error = new Error(`Select option index out of range: ${options.index}`);
        this.eventBus.emit('input:fill:error', { selector, error });
        throw error;
      }
      el.selectedIndex = options.index;
    } else {
      const error = new Error('fillSelect requires value or index');
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }

    if (trigger) {
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  /**
   * Set a checkbox or switch checked state
   */
  async fillCheckbox(
    selector: string,
    checked: boolean,
    options?: { triggerEvents?: boolean }
  ): Promise<void> {
    const el = document.querySelector(selector) as HTMLInputElement | null;
    if (!el) {
      const error = new Error(`Checkbox element not found: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }
    if (el.type !== 'checkbox' && el.type !== 'radio') {
      const error = new Error(`Element is not a checkbox/radio: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }

    const trigger = options?.triggerEvents !== false;
    el.checked = checked;
    if (trigger) {
      el.dispatchEvent(new Event('change', { bubbles: true }));
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, view: window }));
    }
  }

  /**
   * Select a radio button by value or index within the same name group
   */
  async fillRadio(
    selector: string,
    options: { value?: string; index?: number; triggerEvents?: boolean }
  ): Promise<void> {
    const el = document.querySelector(selector) as HTMLInputElement | null;
    if (!el) {
      const error = new Error(`Radio element not found: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }
    if (el.type !== 'radio') {
      const error = new Error(`Element is not a radio: ${selector}`);
      this.eventBus.emit('input:fill:error', { selector, error });
      throw error;
    }

    const trigger = options.triggerEvents !== false;
    if (options.value != null) {
      const group = document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${el.name}"]`);
      const found = Array.from(group).find((r) => r.value === options.value);
      if (found) {
        found.checked = true;
        if (trigger) {
          found.dispatchEvent(new Event('change', { bubbles: true }));
          found.dispatchEvent(new MouseEvent('click', { bubbles: true, view: window }));
        }
      }
    } else if (typeof options.index === 'number') {
      const group = document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${el.name}"]`);
      const target = group[options.index];
      if (target) {
        target.checked = true;
        if (trigger) {
          target.dispatchEvent(new Event('change', { bubbles: true }));
          target.dispatchEvent(new MouseEvent('click', { bubbles: true, view: window }));
        }
      }
    }
  }

  /**
   * Fill multiple input fields sequentially
   * @param inputs - Array of input configurations
   */
  async fillMultiple(
    inputs: Array<{
      selector: string;
      value: string;
      options?: {
        animationSpeed?: number;
        triggerEvents?: boolean;
        focus?: boolean;
        clearFirst?: boolean;
      };
    }>
  ): Promise<void> {
    for (const input of inputs) {
      await this.fillInput(input.selector, input.value, input.options);
    }
  }
}

