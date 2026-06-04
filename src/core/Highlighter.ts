export interface HighlightOptions {
  /** Pulse animation on the highlight overlay */
  pulse?: boolean;
  /** Dim the rest of the page (spotlight) */
  dimRestOfPage?: boolean;
  /** Show arrow pointing to target */
  arrow?: boolean;
}

/**
 * Highlighter creates overlay highlights for DOM elements.
 * Uses absolute positioning and auto-cleanup on module change.
 */
export class Highlighter {
  private overlay: HTMLElement | null = null;
  private dimOverlay: HTMLElement | null = null;
  private arrowEl: HTMLElement | null = null;
  private highlightedElement: HTMLElement | null = null;
  private highlightOptions: HighlightOptions = {};

  /**
   * Highlight a DOM element with an overlay
   * @param selector - CSS selector for the element to highlight
   * @param className - Optional CSS class name to apply to overlay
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

    const rect = element.getBoundingClientRect();
    const padding = 10;
    const borderWidth = 10;

    // Dim rest of page (spotlight): transparent div at highlight rect, box-shadow fills the rest
    if (dimRestOfPage) {
      this.dimOverlay = document.createElement('div');
      this.dimOverlay.id = 'tour-highlight-dim';
      this.dimOverlay.className = 'tour-highlight-dim';
      const pad = 8;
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
      });
      document.body.appendChild(this.dimOverlay);
      this.updateDimCutout();
    }

    // Main highlight overlay
    this.overlay = document.createElement('div');
    this.overlay.style.position = 'absolute';
    this.overlay.style.left = `${rect.left + window.scrollX - borderWidth - padding}px`;
    this.overlay.style.top = `${rect.top + window.scrollY - borderWidth - padding}px`;
    this.overlay.style.width = `${rect.width + (borderWidth * 2) + (padding * 2)}px`;
    this.overlay.style.height = `${rect.height + (borderWidth * 2) + (padding * 2)}px`;
    this.overlay.style.pointerEvents = 'none';
    this.overlay.style.zIndex = '9999';
    this.overlay.style.boxSizing = 'border-box';
    this.overlay.style.border = `${borderWidth}px solid #ff0000`;
    this.overlay.style.backgroundColor = 'rgba(255, 0, 0, 0.1)';
    this.overlay.style.padding = `${padding}px`;
    if (pulse) {
      this.overlay.classList.add('tour-highlight-pulse');
    }
    if (className) {
      this.overlay.classList.add(...className.trim().split(/\s+/));
    }
    document.body.appendChild(this.overlay);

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
        zIndex: '9999',
      });
      this.arrowEl.innerHTML = `
        <svg viewBox="0 0 40 100" preserveAspectRatio="none" style="width:100%;height:100%;display:block;">
          <defs><marker id="tour-arrowhead" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto"><polygon points="0,0 10,5 0,10" fill="#ff0000"/></marker></defs>
          <line x1="20" y1="0" x2="20" y2="90" stroke="#ff0000" stroke-width="3" marker-end="url(#tour-arrowhead)"/>
        </svg>
      `;
      document.body.appendChild(this.arrowEl);
      this.updateArrowPosition();
    }

    this.updatePosition();
    window.addEventListener('scroll', this.updatePosition);
    window.addEventListener('resize', this.updatePosition);
  }

  private injectHighlightStyles(): void {
    if (document.getElementById('tour-highlight-styles')) return;
    const style = document.createElement('style');
    style.id = 'tour-highlight-styles';
    style.textContent = `
      @keyframes tour-highlight-pulse-keyframes {
        0%, 100% { box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.4); }
        50% { box-shadow: 0 0 0 12px rgba(255, 0, 0, 0); }
      }
      .tour-highlight-pulse {
        animation: tour-highlight-pulse-keyframes 1.5s ease-in-out infinite;
      }
    `;
    document.head.appendChild(style);
  }

  private updateDimCutout(): void {
    if (!this.dimOverlay || !this.highlightedElement) return;
    const rect = this.highlightedElement.getBoundingClientRect();
    const pad = 8;
    const left = rect.left - pad;
    const top = rect.top - pad;
    const w = rect.width + pad * 2;
    const h = rect.height + pad * 2;
    this.dimOverlay.style.left = `${left}px`;
    this.dimOverlay.style.top = `${top}px`;
    this.dimOverlay.style.width = `${w}px`;
    this.dimOverlay.style.height = `${h}px`;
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
   * Update overlay position (called on scroll/resize)
   */
  private updatePosition = (): void => {
    if (!this.highlightedElement) return;

    const rect = this.highlightedElement.getBoundingClientRect();
    const padding = 10;
    const borderWidth = 10;

    if (this.overlay) {
      this.overlay.style.left = `${rect.left + window.scrollX - borderWidth - padding}px`;
      this.overlay.style.top = `${rect.top + window.scrollY - borderWidth - padding}px`;
      this.overlay.style.width = `${rect.width + (borderWidth * 2) + (padding * 2)}px`;
      this.overlay.style.height = `${rect.height + (borderWidth * 2) + (padding * 2)}px`;
    }
    this.updateDimCutout();
    this.updateArrowPosition();
  };

  /**
   * Clear the current highlight
   */
  clear(): void {
    window.removeEventListener('scroll', this.updatePosition);
    window.removeEventListener('resize', this.updatePosition);
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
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
    return this.overlay !== null;
  }
}

