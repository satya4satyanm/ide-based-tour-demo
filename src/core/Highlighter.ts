export interface HighlightOptions {
  /** Pulse animation on the highlight */
  pulse?: boolean;
  /** Dim the rest of the page (spotlight) */
  dimRestOfPage?: boolean;
  /** Show arrow pointing to target */
  arrow?: boolean;
}

const TARGET_CLASS = 'tour-highlight-target';
const CURSOR_ON_CLASS = 'tour-highlight-cursor-on';
const PULSE_CLASS = 'tour-highlight-pulse';

/**
 * Highlighter elevates DOM elements during the tour with scale, tilt, and shadow.
 * Layout is preserved (transform does not affect document flow).
 */
export class Highlighter {
  private dimOverlay: HTMLElement | null = null;
  private arrowEl: HTMLElement | null = null;
  private highlightedElement: HTMLElement | null = null;
  private highlightOptions: HighlightOptions = {};
  private appliedClasses: string[] = [];

  /**
   * Highlight a DOM element
   * @param selector - CSS selector for the element to highlight
   * @param className - Optional CSS class names to apply to the target element
   * @param options - Optional pulse, dimRestOfPage, arrow
   */
  highlight(selector: string, className?: string, options?: HighlightOptions): void {
    this.clear();

    const element = document.querySelector(selector) as HTMLElement;
    if (!element) {
      console.warn(`Element not found for selector: ${selector}`);
      return;
    }

    this.highlightedElement = element;
    this.highlightOptions = options ?? {};
    const { pulse = false, dimRestOfPage = false, arrow = false } = this.highlightOptions;

    this.injectHighlightStyles();

    element.classList.add(TARGET_CLASS);
    if (pulse) {
      element.classList.add(PULSE_CLASS);
    }
    if (className) {
      const extra = className.trim().split(/\s+/).filter(Boolean);
      this.appliedClasses = extra;
      element.classList.add(...extra);
    }

    const rect = element.getBoundingClientRect();

    // Dim rest of page (spotlight): transparent div at highlight rect, box-shadow fills the rest
    if (dimRestOfPage) {
      this.dimOverlay = document.createElement('div');
      this.dimOverlay.id = 'tour-highlight-dim';
      this.dimOverlay.className = 'tour-highlight-dim';
      this.positionDimOverlay(rect);
      document.body.appendChild(this.dimOverlay);
      this.updateDimCutout();
    }

    // Arrow pointing to target (from top-center of viewport downward)
    if (arrow) {
      this.arrowEl = document.createElement('div');
      this.arrowEl.id = 'tour-highlight-arrow';
      this.arrowEl.className = 'tour-highlight-arrow';
      this.arrowEl.setAttribute('aria-hidden', 'true');
      const arrowSize = 20;
      const viewportCenterX = window.innerWidth / 2;
      const tipY = rect.top + rect.height / 2;
      const fromY = Math.max(40, tipY - 80);
      Object.assign(this.arrowEl.style, {
        position: 'fixed',
        left: `${viewportCenterX - arrowSize}px`,
        top: `${fromY}px`,
        width: `${arrowSize * 2}px`,
        height: `${Math.max(20, tipY - fromY)}px`,
        pointerEvents: 'none',
        zIndex: '10001',
      });
      this.arrowEl.innerHTML = `
        <svg viewBox="0 0 40 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block;">
          <defs><marker id="tour-arrowhead" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><polygon points="0,0 10,5 0,10" fill="#3b82f6"/></marker></defs>
          <line x1="20" y1="0" x2="20" y2="90" stroke="#3b82f6" stroke-width="3" marker-end="url(#tour-arrowhead)"/>
        </svg>
      `;
      document.body.appendChild(this.arrowEl);
      this.updateArrowPosition();
    }

    window.addEventListener('scroll', this.updatePosition, true);
    window.addEventListener('resize', this.updatePosition);
  }

  private positionDimOverlay(rect: DOMRect): void {
    if (!this.dimOverlay) return;
    const pad = 12;
    const left = rect.left - pad;
    const top = rect.top - pad;
    const w = rect.width + pad * 2;
    const h = rect.height + pad * 2;
    Object.assign(this.dimOverlay.style, {
      position: 'fixed',
      left: `${left}px`,
      top: `${top}px`,
      width: `${w}px`,
      height: `${h}px`,
      pointerEvents: 'none',
      zIndex: '9998',
      boxShadow: '0 0 0 9999px rgba(0,0,0,0.5)',
      borderRadius: '8px',
    });
  }

  private injectHighlightStyles(): void {
    let style = document.getElementById('tour-highlight-styles') as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement('style');
      style.id = 'tour-highlight-styles';
      document.head.appendChild(style);
    }
    // Always refresh rules so hot reload / rebuild picks up style changes
    style.textContent = `
      .${TARGET_CLASS} {
        position: relative;
        z-index: 10000;
        box-sizing: border-box;
        transform: scale(1.06);
        transform-origin: center center;
        box-shadow: 0 3px 6px rgba(0, 0, 0, 0.28);
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1),
          box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .${TARGET_CLASS}.${CURSOR_ON_CLASS} {
        transform: scale(1.06) rotate(-2deg);
      }
      .${TARGET_CLASS}.${CURSOR_ON_CLASS}::after {
        content: '';
        position: absolute;
        inset: -3px;
        border: 3px solid #000;
        border-radius: inherit;
        pointer-events: none;
        z-index: 1;
        box-sizing: border-box;
      }
      @keyframes tour-highlight-pulse-keyframes {
        0%, 100% {
          box-shadow: 0 3px 6px rgba(0, 0, 0, 0.28);
        }
        50% {
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.36);
        }
      }
      .${TARGET_CLASS}.${PULSE_CLASS} {
        animation: tour-highlight-pulse-keyframes 1.5s ease-in-out infinite;
      }
    `;
  }

  private updateDimCutout(): void {
    if (!this.dimOverlay || !this.highlightedElement) return;
    const rect = this.highlightedElement.getBoundingClientRect();
    this.positionDimOverlay(rect);
  }

  private updateArrowPosition(): void {
    if (!this.arrowEl || !this.highlightedElement) return;
    const rect = this.highlightedElement.getBoundingClientRect();
    const tipY = rect.top + rect.height / 2;
    const fromY = Math.max(40, tipY - 80);
    const viewportCenterX = window.innerWidth / 2;
    this.arrowEl.style.left = `${viewportCenterX - 20}px`;
    this.arrowEl.style.top = `${fromY}px`;
    this.arrowEl.style.height = `${Math.max(20, tipY - fromY)}px`;
  }

  /**
   * Update dim/arrow position (called on scroll/resize)
   */
  private updatePosition = (): void => {
    if (!this.highlightedElement) return;
    this.updateDimCutout();
    this.updateArrowPosition();
  };

  /**
   * Apply or remove tilt. Call with true only after the simulated cursor has arrived on this element.
   */
  setCursorOnTarget(active: boolean): void {
    if (!this.highlightedElement) return;
    if (active) {
      this.highlightedElement.classList.add(CURSOR_ON_CLASS);
    } else {
      this.highlightedElement.classList.remove(CURSOR_ON_CLASS);
    }
  }

  private removeTargetStyles(): void {
    if (!this.highlightedElement) return;
    this.highlightedElement.classList.remove(
      TARGET_CLASS,
      CURSOR_ON_CLASS,
      PULSE_CLASS,
      ...this.appliedClasses
    );
    this.appliedClasses = [];
  }

  /**
   * Clear the current highlight
   */
  clear(): void {
    window.removeEventListener('scroll', this.updatePosition, true);
    window.removeEventListener('resize', this.updatePosition);
    this.removeTargetStyles();
    if (this.dimOverlay) {
      this.dimOverlay.remove();
      this.dimOverlay = null;
    }
    if (this.arrowEl) {
      this.arrowEl.remove();
      this.arrowEl = null;
    }
    this.highlightedElement = null;
  }

  /**
   * Get the currently highlighted element
   * @returns Highlighted element or null
   */
  getHighlightedElement(): HTMLElement | null {
    return this.highlightedElement;
  }

  /**
   * Check if an element is currently highlighted
   * @returns True if highlighting is active
   */
  isHighlighting(): boolean {
    return this.highlightedElement !== null;
  }
}
