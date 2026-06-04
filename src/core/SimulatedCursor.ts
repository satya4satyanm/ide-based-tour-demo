import type { EventBus } from './EventBus.js';

/**
 * SimulatedCursor shows a programmatic cursor that moves to a target element and can trigger a click.
 * Used for demo video recording so the recording shows a visible cursor without requiring the user to move the mouse.
 */
export class SimulatedCursor {
  private eventBus: EventBus;
  private cursorEl: HTMLElement | null = null;
  private moveDuration: number = 400;
  private clickHoldMs: number = 120;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  static isSupported(): boolean {
    return typeof document !== 'undefined';
  }

  private ensureCursorElement(): HTMLElement {
    if (this.cursorEl && document.body.contains(this.cursorEl)) {
      return this.cursorEl;
    }

    this.cursorEl = document.createElement('div');
    this.cursorEl.id = 'tour-simulated-cursor';
    this.cursorEl.setAttribute('aria-hidden', 'true');
    const size = 48;
    const half = size / 2;
    Object.assign(this.cursorEl.style, {
      position: 'fixed',
      width: `${size}px`,
      height: `${size}px`,
      marginLeft: `-${half}px`,
      marginTop: `-${half}px`,
      pointerEvents: 'none',
      zIndex: '10002',
      transition: `left ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`,
      display: 'none',
    });

    // Big black SVG cursor (pointer)
    this.cursorEl.innerHTML = `
      <svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.4));">
        <path fill="#111" stroke="#111" stroke-width="1.2" d="M5 3l14 9.5L10 14l-2 7 2-7z"/>
      </svg>
    `;

    document.body.appendChild(this.cursorEl);
    return this.cursorEl;
  }

  /**
   * Show the simulated cursor at the given viewport coordinates.
   */
  showAt(x: number, y: number): void {
    const el = this.ensureCursorElement();
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.style.display = 'block';
    el.style.transition = 'none';
    requestAnimationFrame(() => {
      if (el.style) el.style.transition = `left ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
    });
  }

  /**
   * Move the cursor to the center of the element matching the selector (no click).
   * Use when the tour focuses on an element so the cursor follows the focus.
   */
  async moveTo(
    selector: string,
    options?: { moveDuration?: number }
  ): Promise<void> {
    const element = document.querySelector(selector) as HTMLElement | null;
    if (!element) {
      console.warn(`SimulatedCursor: element not found: ${selector}`);
      return;
    }

    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await this.delay(200);

    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const duration = options?.moveDuration ?? this.moveDuration;
    const el = this.ensureCursorElement();
    el.style.transition = `left ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
    el.style.display = 'block';
    el.style.left = `${centerX}px`;
    el.style.top = `${centerY}px`;

    await this.delay(duration);
  }

  /**
   * Move the cursor to the center of the element matching the selector, then optionally click.
   * @param selector - CSS selector for the target element
   * @param options - moveDuration, performClick, clickHoldMs
   * @returns Promise that resolves when move (and click if requested) is complete
   */
  async moveToAndClick(
    selector: string,
    options?: { moveDuration?: number; performClick?: boolean; clickHoldMs?: number }
  ): Promise<void> {
    const element = document.querySelector(selector) as HTMLElement | null;
    if (!element) {
      console.warn(`SimulatedCursor: element not found: ${selector}`);
      return;
    }

    const duration = options?.moveDuration ?? this.moveDuration;
    const performClick = options?.performClick !== false;
    const holdMs = options?.clickHoldMs ?? this.clickHoldMs;

    // Scroll into view first
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await this.delay(300);

    const rect = element.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const el = this.ensureCursorElement();
    el.style.transition = `left ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
    el.style.display = 'block';
    el.style.left = `${centerX}px`;
    el.style.top = `${centerY}px`;

    await this.delay(duration);

    if (performClick) {
      this.eventBus.emit('cursor:click', { x: centerX, y: centerY, button: 0 });
      await this.animateClick(holdMs);
    }
  }

  private animateClick(holdMs: number): Promise<void> {
    const el = this.cursorEl;
    if (!el) return Promise.resolve();

    el.style.transform = 'scale(0.85)';
    return this.delay(holdMs).then(() => {
      el.style.transform = '';
    });
  }

  /**
   * Hide the simulated cursor.
   */
  hide(): void {
    if (this.cursorEl) {
      this.cursorEl.style.display = 'none';
    }
  }

  /**
   * Set move animation duration in ms.
   */
  setMoveDuration(ms: number): void {
    this.moveDuration = ms;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }

  destroy(): void {
    this.hide();
    if (this.cursorEl && this.cursorEl.parentNode) {
      this.cursorEl.remove();
      this.cursorEl = null;
    }
  }
}
