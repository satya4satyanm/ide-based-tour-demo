import type { TourModule, Caption, Subscription, TourConfig } from './types.js';
import { EventBus } from './EventBus.js';

/**
 * TourUIRenderer displays captions and module information as floating overlays.
 * Captions are shown at the bottom middle, current module at the top right.
 */
export class TourUIRenderer {
  private eventBus: EventBus;
  private uiRoot: HTMLElement | null = null;
  private captionContainer: HTMLElement | null = null;
  private moduleContainer: HTMLElement | null = null;
  private progressContainer: HTMLElement | null = null;
  private watermarkContainer: HTMLElement | null = null;
  private currentCaption: Caption | null = null;
  private currentModule: TourModule | null = null;
  private showStepNumbers: boolean = false;
  private showProgressBar: boolean = false;
  private subscriptions: Subscription[] = [];

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.createContainers();
    this.setupEventListeners();
  }

  /**
   * Create the UI containers for captions and module display
   */
  private createContainers(): void {
    // Create UI root (holds CSS variables + children)
    this.uiRoot = document.createElement('div');
    this.uiRoot.id = 'tour-ui-root';
    // Keep root "inert" so it doesn't block page interaction
    this.uiRoot.style.position = 'fixed';
    this.uiRoot.style.inset = '0';
    this.uiRoot.style.pointerEvents = 'none';
    this.uiRoot.style.zIndex = '10000';
    document.body.appendChild(this.uiRoot);

    // Create caption container (bottom middle)
    this.captionContainer = document.createElement('div');
    this.captionContainer.id = 'tour-caption-container';
    this.captionContainer.style.position = 'fixed';
    this.captionContainer.style.bottom = '20px';
    this.captionContainer.style.left = '50%';
    this.captionContainer.style.transform = 'translateX(-50%)';
    this.captionContainer.style.maxWidth = '600px';
    this.captionContainer.style.width = '90%';
    this.captionContainer.style.padding = '16px 24px';
    this.captionContainer.style.backgroundColor = 'var(--tour-caption-bg, rgba(0, 0, 0, 0.85))';
    this.captionContainer.style.color = 'var(--tour-caption-color, #ffffff)';
    this.captionContainer.style.borderRadius = 'var(--tour-caption-radius, 8px)';
    this.captionContainer.style.boxShadow = 'var(--tour-caption-shadow, 0 4px 12px rgba(0, 0, 0, 0.3))';
    this.captionContainer.style.zIndex = '10000';
    this.captionContainer.style.fontFamily = 'var(--tour-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)';
    this.captionContainer.style.fontSize = 'var(--tour-caption-font-size, 16px)';
    this.captionContainer.style.lineHeight = 'var(--tour-caption-line-height, 1.5)';
    this.captionContainer.style.display = 'none';
    this.captionContainer.style.pointerEvents = 'none';
    this.uiRoot.appendChild(this.captionContainer);

    // Create module container (top right)
    this.moduleContainer = document.createElement('div');
    this.moduleContainer.id = 'tour-module-container';
    this.moduleContainer.style.position = 'fixed';
    this.moduleContainer.style.top = '20px';
    this.moduleContainer.style.right = '20px';
    this.moduleContainer.style.padding = '12px 20px';
    this.moduleContainer.style.backgroundColor = 'var(--tour-module-bg, rgba(59, 130, 246, 0.9))';
    this.moduleContainer.style.color = 'var(--tour-module-color, #ffffff)';
    this.moduleContainer.style.borderRadius = 'var(--tour-module-radius, 6px)';
    this.moduleContainer.style.boxShadow = 'var(--tour-module-shadow, 0 2px 8px rgba(0, 0, 0, 0.2))';
    this.moduleContainer.style.zIndex = '10000';
    this.moduleContainer.style.fontFamily = 'var(--tour-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)';
    this.moduleContainer.style.fontSize = 'var(--tour-module-font-size, 14px)';
    this.moduleContainer.style.fontWeight = 'var(--tour-module-font-weight, 500)';
    this.moduleContainer.style.display = 'none';
    this.moduleContainer.style.pointerEvents = 'none';
    this.uiRoot.appendChild(this.moduleContainer);

    // Progress container (step numbers + progress bar)
    this.progressContainer = document.createElement('div');
    this.progressContainer.id = 'tour-progress-container';
    this.progressContainer.style.position = 'fixed';
    this.progressContainer.style.bottom = '80px';
    this.progressContainer.style.left = '50%';
    this.progressContainer.style.transform = 'translateX(-50%)';
    this.progressContainer.style.zIndex = '10000';
    this.progressContainer.style.display = 'none';
    this.progressContainer.style.pointerEvents = 'none';
    this.progressContainer.style.fontFamily = 'var(--tour-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)';
    this.progressContainer.style.fontSize = 'var(--tour-progress-font-size, 14px)';
    this.progressContainer.style.color = 'var(--tour-progress-color, rgba(255,255,255,0.9))';
    this.uiRoot.appendChild(this.progressContainer);

    // Watermark (optional, configured via settings.ui.watermark)
    this.watermarkContainer = document.createElement('div');
    this.watermarkContainer.id = 'tour-watermark-container';
    this.watermarkContainer.style.position = 'fixed';
    this.watermarkContainer.style.bottom = '12px';
    this.watermarkContainer.style.right = '12px';
    this.watermarkContainer.style.padding = '6px 10px';
    this.watermarkContainer.style.backgroundColor = 'var(--tour-watermark-bg, rgba(0, 0, 0, 0.55))';
    this.watermarkContainer.style.color = 'var(--tour-watermark-color, rgba(255, 255, 255, 0.95))';
    this.watermarkContainer.style.borderRadius = 'var(--tour-watermark-radius, 999px)';
    this.watermarkContainer.style.boxShadow = 'var(--tour-watermark-shadow, 0 2px 10px rgba(0, 0, 0, 0.18))';
    this.watermarkContainer.style.fontFamily = 'var(--tour-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif)';
    this.watermarkContainer.style.fontSize = 'var(--tour-watermark-font-size, 12px)';
    this.watermarkContainer.style.letterSpacing = 'var(--tour-watermark-letter-spacing, 0.2px)';
    this.watermarkContainer.style.display = 'none';
    this.watermarkContainer.style.pointerEvents = 'none';
    this.uiRoot.appendChild(this.watermarkContainer);
  }

  /**
   * Set up event listeners for tour events
   */
  private setupEventListeners(): void {
    // Apply UI settings on init (theme + watermark)
    this.subscriptions.push(
      this.eventBus.on('tour:init', (payload: { config: TourConfig }) => {
        this.applyUISettings(payload.config);
      })
    );

    // Show caption when caption:show event is emitted
    this.subscriptions.push(
      this.eventBus.on('caption:show', (payload: { caption: Caption; stepIndex?: number; stepTotal?: number }) => {
        this.showCaption(payload.caption);
        this.updateProgress(payload.stepIndex, payload.stepTotal);
      })
    );

    // Hide caption when caption:complete event is emitted
    this.subscriptions.push(
      this.eventBus.on('caption:complete', () => {
        this.hideCaption();
      })
    );

    // Show module when module:start event is emitted
    this.subscriptions.push(
      this.eventBus.on('module:start', (payload: { module: TourModule }) => {
        this.showModule(payload.module);
      })
    );

    // Hide module when module:complete event is emitted
    this.subscriptions.push(
      this.eventBus.on('module:complete', () => {
        // Keep module visible until next module starts
      })
    );

    // Hide everything when tour stops
    this.subscriptions.push(
      this.eventBus.on('tour:stop', () => {
        this.hideCaption();
        this.hideModule();
        this.hideProgress();
        this.hideWatermark();
      })
    );

    // Hide everything when tour completes
    this.subscriptions.push(
      this.eventBus.on('tour:complete', () => {
        this.hideCaption();
        this.hideModule();
        this.hideProgress();
        // Intentionally keep watermark visible after completion when enabled.
      })
    );
  }

  private updateProgress(stepIndex?: number, stepTotal?: number): void {
    if (!this.progressContainer) return;
    const show = (this.showStepNumbers || this.showProgressBar) && stepIndex != null && stepTotal != null && stepTotal > 0;
    if (!show) {
      this.progressContainer.style.display = 'none';
      this.progressContainer.innerHTML = '';
      return;
    }
    this.progressContainer.style.display = 'block';
    let html = '';
    if (this.showStepNumbers) {
      html += `<span class="tour-progress-steps">Step ${stepIndex} of ${stepTotal}</span>`;
    }
    if (this.showProgressBar) {
      const pct = Math.round((stepIndex / stepTotal) * 100);
      html += `
        <div class="tour-progress-bar-wrap" style="margin-top:8px;width:200px;height:6px;background:rgba(255,255,255,0.2);border-radius:999px;overflow:hidden;">
          <div class="tour-progress-bar" style="width:${pct}%;height:100%;background:var(--tour-progress-bar-fill, #3b82f6);border-radius:999px;transition:width 0.3s ease;"></div>
        </div>
      `;
    }
    this.progressContainer.innerHTML = html;
  }

  private hideProgress(): void {
    if (this.progressContainer) {
      this.progressContainer.style.display = 'none';
      this.progressContainer.innerHTML = '';
    }
  }

  /**
   * Apply UI settings (CSS variables + watermark config) from the tour config.
   */
  private applyUISettings(config: TourConfig): void {
    const ui = config.settings?.ui;

    // Apply CSS variables to the UI root so styles stay contained.
    if (this.uiRoot && ui?.cssVariables) {
      for (const [rawKey, value] of Object.entries(ui.cssVariables)) {
        const key = rawKey.startsWith('--') ? rawKey : `--${rawKey}`;
        try {
          this.uiRoot.style.setProperty(key, value);
        } catch {
          // Ignore invalid CSS variables to keep runtime resilient
        }
      }
    }

    this.showStepNumbers = ui?.showStepNumbers === true;
    this.showProgressBar = ui?.showProgressBar === true;

    // Configure watermark
    const watermark = ui?.watermark;
    const enabled = watermark?.enabled === true;
    if (!enabled) {
      this.hideWatermark();
      return;
    }

    const text = (watermark?.text ?? 'Generated with IDE Tour Demo').trim();
    const position = watermark?.position ?? 'bottom-right';
    const opacity =
      typeof watermark?.opacity === 'number' && Number.isFinite(watermark.opacity)
        ? Math.max(0, Math.min(1, watermark.opacity))
        : 0.75;

    this.showWatermark(text, position, opacity);
  }

  private showWatermark(
    text: string,
    position: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left',
    opacity: number
  ): void {
    if (!this.watermarkContainer) {
      return;
    }

    this.watermarkContainer.textContent = text;
    this.watermarkContainer.style.opacity = String(opacity);

    // Reset anchors then apply the selected position.
    this.watermarkContainer.style.top = '';
    this.watermarkContainer.style.bottom = '';
    this.watermarkContainer.style.left = '';
    this.watermarkContainer.style.right = '';

    const inset = '12px';
    if (position.includes('bottom')) {
      this.watermarkContainer.style.bottom = inset;
    } else {
      this.watermarkContainer.style.top = inset;
    }
    if (position.includes('right')) {
      this.watermarkContainer.style.right = inset;
    } else {
      this.watermarkContainer.style.left = inset;
    }

    this.watermarkContainer.style.display = 'block';
  }

  private hideWatermark(): void {
    if (this.watermarkContainer) {
      this.watermarkContainer.style.display = 'none';
      this.watermarkContainer.textContent = '';
    }
  }

  /**
   * Show a caption in the bottom middle container
   * Made public so it can be called to update caption text dynamically
   */
  showCaption(caption: Caption): void {
    if (!this.captionContainer) {
      return;
    }

    this.currentCaption = caption;
    this.captionContainer.textContent = caption.text;
    
    // Apply custom class if provided
    if (caption.className) {
      this.captionContainer.className = caption.className;
    } else {
      this.captionContainer.className = '';
    }

    this.captionContainer.style.display = 'block';
  }

  /**
   * Hide the caption container
   */
  private hideCaption(): void {
    if (this.captionContainer) {
      this.captionContainer.style.display = 'none';
      this.captionContainer.textContent = '';
    }
    this.currentCaption = null;
  }

  /**
   * Show the current module in the top right container
   */
  private showModule(module: TourModule): void {
    if (!this.moduleContainer) {
      return;
    }

    this.currentModule = module;
    this.moduleContainer.textContent = module.name;
    
    // Apply custom class if provided
    if (module.className) {
      this.moduleContainer.className = module.className;
    } else {
      this.moduleContainer.className = '';
    }

    this.moduleContainer.style.display = 'block';
  }

  /**
   * Hide the module container
   */
  private hideModule(): void {
    if (this.moduleContainer) {
      this.moduleContainer.style.display = 'none';
      this.moduleContainer.textContent = '';
    }
    this.currentModule = null;
  }

  /**
   * Clean up and remove UI containers
   */
  destroy(): void {
    // Unsubscribe from event bus to avoid leaking listeners
    for (const sub of this.subscriptions) {
      try {
        sub.unsubscribe();
      } catch {
        // ignore
      }
    }
    this.subscriptions = [];

    if (this.captionContainer) {
      this.captionContainer.remove();
      this.captionContainer = null;
    }
    if (this.moduleContainer) {
      this.moduleContainer.remove();
      this.moduleContainer = null;
    }
    if (this.progressContainer) {
      this.progressContainer.remove();
      this.progressContainer = null;
    }
    if (this.watermarkContainer) {
      this.watermarkContainer.remove();
      this.watermarkContainer = null;
    }
    if (this.uiRoot) {
      this.uiRoot.remove();
      this.uiRoot = null;
    }
    this.currentCaption = null;
    this.currentModule = null;
  }

  /**
   * Get the current caption being displayed
   * @returns Current caption or null
   */
  getCurrentCaption(): Caption | null {
    return this.currentCaption;
  }

  /**
   * Get the current module being displayed
   * @returns Current module or null
   */
  getCurrentModule(): TourModule | null {
    return this.currentModule;
  }
}

