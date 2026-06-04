import type { EventBus } from './EventBus.js';

const CURSOR_SIZE = 40;
/** Hotspot at pointer tip (top-left of arrow) */
const HOTSPOT_X = 6;
const HOTSPOT_Y = 5;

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

  private injectCursorStyles(): void {
    if (document.getElementById('tour-simulated-cursor-styles')) return;
    const style = document.createElement('style');
    style.id = 'tour-simulated-cursor-styles';
    style.textContent = `
      #tour-simulated-cursor {
        filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35));
      }
      #tour-simulated-cursor.tour-cursor-clicking {
        animation: tour-cursor-click 0.14s ease-out;
      }
      @keyframes tour-cursor-click {
        0% { transform: scale(1); }
        45% { transform: scale(0.88); }
        100% { transform: scale(1); }
      }
      #tour-simulated-cursor .tour-cursor-ring {
        position: absolute;
        left: ${HOTSPOT_X - 2}px;
        top: ${HOTSPOT_Y - 2}px;
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 2px solid rgba(59, 130, 246, 0.9);
        pointer-events: none;
        opacity: 0;
        transform: translate(-50%, -50%) scale(0.4);
      }
      #tour-simulated-cursor.tour-cursor-clicking .tour-cursor-ring {
        animation: tour-cursor-ring 0.35s ease-out forwards;
      }
      @keyframes tour-cursor-ring {
        0% {
          opacity: 0.9;
          transform: translate(-50%, -50%) scale(0.4);
        }
        100% {
          opacity: 0;
          transform: translate(-50%, -50%) scale(2.2);
        }
      }
    `;
    document.head.appendChild(style);
  }

  private ensureCursorElement(): HTMLElement {
    if (this.cursorEl && document.body.contains(this.cursorEl)) {
      return this.cursorEl;
    }

    this.injectCursorStyles();

    this.cursorEl = document.createElement('div');
    this.cursorEl.id = 'tour-simulated-cursor';
    this.cursorEl.setAttribute('aria-hidden', 'true');
    Object.assign(this.cursorEl.style, {
      position: 'fixed',
      width: `${CURSOR_SIZE}px`,
      height: `${CURSOR_SIZE}px`,
      marginLeft: `-${HOTSPOT_X}px`,
      marginTop: `-${HOTSPOT_Y}px`,
      pointerEvents: 'none',
      zIndex: '10002',
      transition: `left ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`,
      display: 'none',
      transformOrigin: `${HOTSPOT_X}px ${HOTSPOT_Y}px`,
    });

    this.cursorEl.innerHTML = `
      <svg viewBox="0 0 32 32" width="${CURSOR_SIZE}" height="${CURSOR_SIZE}" style="display:block;" aria-hidden="true">
        <path
          d="M6.5 3.5 L6.5 24.5 L13.2 18.8 L17.2 27.5 L21.5 25.8 L17.8 17.2 L25.5 17.2 Z"
          fill="#1a1a1a"
          stroke="#ffffff"
          stroke-width="1.75"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
      <span class="tour-cursor-ring" aria-hidden="true"></span>
    `;

    document.body.appendChild(this.cursorEl);
    return this.cursorEl;
  }

  private positionAt(el: HTMLElement, x: number, y: number, duration: number): void {
    el.style.transition = `left ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
    el.style.display = 'block';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  /**
   * Show the simulated cursor at the given viewport coordinates (tip at x, y).
   */
  showAt(x: number, y: number): void {
    const el = this.ensureCursorElement();
    el.style.transition = 'none';
    this.positionAt(el, x, y, this.moveDuration);
    requestAnimationFrame(() => {
      if (el.isConnected) {
        el.style.transition = `left ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94), top ${this.moveDuration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94)`;
      }
    });
  }

  /**
   * Move the cursor to the center of the element matching the selector (no click).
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

    const { x, y } = this.targetPoint(element);
    const duration = options?.moveDuration ?? this.moveDuration;
    const el = this.ensureCursorElement();
    this.positionAt(el, x, y, duration);

    await this.delay(duration);
  }

  /**
   * Move the cursor to the element, then optionally click.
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

    element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await this.delay(300);

    const { x, y } = this.targetPoint(element);
    const el = this.ensureCursorElement();
    this.positionAt(el, x, y, duration);

    await this.delay(duration);

    if (performClick) {
      this.eventBus.emit('cursor:click', { x, y, button: 0 });
      await this.animateClick(holdMs);
    }
  }

  private targetPoint(element: HTMLElement): { x: number; y: number } {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }

  private animateClick(holdMs: number): Promise<void> {
    const el = this.cursorEl;
    if (!el) return Promise.resolve();

    el.classList.remove('tour-cursor-clicking');
    void el.offsetWidth;
    el.classList.add('tour-cursor-clicking');

    return this.delay(Math.max(holdMs, 140)).then(() => {
      el.classList.remove('tour-cursor-clicking');
    });
  }

  /**
   * Hide the simulated cursor.
   */
  hide(): void {
    if (this.cursorEl) {
      this.cursorEl.style.display = 'none';
      this.cursorEl.classList.remove('tour-cursor-clicking');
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
