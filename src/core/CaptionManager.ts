import type { Caption, TourModule } from './types.js';
import { Scheduler } from './Scheduler.js';
import { EventBus } from './EventBus.js';

/**
 * CaptionManager validates captions and manages their sequence per module.
 * Enforces approval requirements and interfaces with Scheduler.
 */
export type WaitForSelectorFn = (selector: string, timeout: number) => Promise<void>;

export class CaptionManager {
  private scheduler: Scheduler;
  private eventBus: EventBus;
  private waitForSelectorFn: WaitForSelectorFn | null = null;
  private currentModule: TourModule | null = null;
  private currentCaptionIndex: number = -1;
  private tourId: string = '';
  private currentCaptionId: string | null = null;
  private ttsCompletionHandler: ((payload: { captionId?: string }) => void) | null = null;
  private fallbackTimeoutId: ReturnType<typeof setTimeout> | null = null;

  constructor(eventBus: EventBus, waitForSelectorFn?: WaitForSelectorFn | null) {
    this.scheduler = new Scheduler();
    this.eventBus = eventBus;
    this.waitForSelectorFn = waitForSelectorFn ?? null;
  }

  /**
   * Initialize caption manager for a module
   * @param tourId - Tour identifier
   * @param module - Module to manage captions for
   */
  initialize(tourId: string, module: TourModule): void {
    this.tourId = tourId;
    this.currentModule = module;
    this.currentCaptionIndex = -1;
    this.scheduler.reset();

    // Validate all captions in the module
    this.validateModuleCaptions(module);
  }

  /**
   * Validate all captions in a module
   * @param module - Module to validate
   * @throws Error if any caption is invalid or unapproved
   */
  private validateModuleCaptions(module: TourModule): void {
    if (!module.captions || module.captions.length === 0) {
      throw new Error(`Module "${module.id}" has no captions`);
    }

    for (const caption of module.captions) {
      this.validateCaption(caption);
    }
  }

  /**
   * Validate a single caption
   * @param caption - Caption to validate
   * @throws Error if caption is invalid or unapproved
   */
  private validateCaption(caption: Caption): void {
    if (!caption.id) {
      throw new Error('Caption must have an id');
    }

    if (!caption.text || typeof caption.text !== 'string') {
      throw new Error(`Caption "${caption.id}" must have a text property`);
    }

    if (typeof caption.duration !== 'number' || caption.duration < 0) {
      throw new Error(`Caption "${caption.id}" must have a non-negative duration`);
    }

    if (!caption.approved) {
      throw new Error(
        `Caption "${caption.id}" is not approved. All captions must have approved: true`
      );
    }
  }

  /**
   * Start displaying the next caption
   * @returns True if there are more captions, false if module is complete
   */
  async startNextCaption(): Promise<boolean> {
    if (!this.currentModule) {
      throw new Error('CaptionManager not initialized');
    }

    this.currentCaptionIndex++;

    if (this.currentCaptionIndex >= this.currentModule.captions.length) {
      return Promise.resolve(false); // Module complete
    }

    const caption = this.currentModule.captions[this.currentCaptionIndex];
    
    // Validate caption before displaying
    this.validateCaption(caption);

    // Optional: wait for selector before showing this step
    if (caption.waitForSelector && this.waitForSelectorFn) {
      const timeout = caption.waitTimeout ?? 5000;
      await this.waitForSelectorFn(caption.waitForSelector, timeout);
    }

    // Store current caption ID
    this.currentCaptionId = caption.id;

    const stepIndex = this.currentCaptionIndex + 1;
    const stepTotal = this.currentModule.captions.length;

    // Emit caption:show event
    this.eventBus.emit('caption:show', {
      tourId: this.tourId,
      moduleId: this.currentModule.id,
      captionId: caption.id,
      caption,
      stepIndex,
      stepTotal,
    });

    // Wait for TTS completion instead of fixed duration
    return new Promise<boolean>((resolve) => {
      let resolved = false;
      let ttsStarted = false;
      let ttsStartHandler: ((payload: { captionId?: string }) => void) | null = null;

      // Clean up any existing handler
      if (this.ttsCompletionHandler) {
        this.eventBus.off('tts:complete', this.ttsCompletionHandler);
      }

      // Set up TTS completion handler
      this.ttsCompletionHandler = (payload: { captionId?: string }) => {
        // Only complete if this is the current caption's TTS completion
        if (payload.captionId === this.currentCaptionId && !resolved) {
          // Check if caption has readText - if so, wait for readText audio to complete
          if (caption.readText && caption.readText.generateAudio !== false) {
            // Set up handler for readText audio completion
            const readTextCompleteHandler = () => {
              // Only resolve if this is for the current caption
              // We check by verifying we're still on the same caption
              if (!resolved && this.currentCaptionId === caption.id) {
                resolved = true;
                this.eventBus.off('text:read:audio:complete', readTextCompleteHandler);
                this.cleanupCompletionHandler();
                if (ttsStartHandler) {
                  this.eventBus.off('tts:start', ttsStartHandler);
                }
                if (this.fallbackTimeoutId) {
                  clearTimeout(this.fallbackTimeoutId);
                  this.fallbackTimeoutId = null;
                }
                // Don't emit caption:complete again, just resolve
                this.completeCaption(caption, resolve, false);
              }
            };
            
            // Wait for readText audio to complete
            this.eventBus.on('text:read:audio:complete', readTextCompleteHandler);
            
            // Emit caption:complete event to trigger readText processing in TourEngine
            // But don't resolve yet - wait for readText audio
            this.eventBus.emit('caption:complete', {
              tourId: this.tourId,
              moduleId: this.currentModule!.id,
              captionId: caption.id,
            });
            
            // Set a timeout for readText audio (60 seconds max)
            setTimeout(() => {
              if (!resolved) {
                resolved = true;
                this.eventBus.off('text:read:audio:complete', readTextCompleteHandler);
                this.cleanupCompletionHandler();
                if (ttsStartHandler) {
                  this.eventBus.off('tts:start', ttsStartHandler);
                }
                if (this.fallbackTimeoutId) {
                  clearTimeout(this.fallbackTimeoutId);
                  this.fallbackTimeoutId = null;
                }
                // Don't emit caption:complete again, just resolve
                this.completeCaption(caption, resolve, false);
              }
            }, 60000);
          } else {
            // No readText, complete immediately
            resolved = true;
            this.cleanupCompletionHandler();
            if (ttsStartHandler) {
              this.eventBus.off('tts:start', ttsStartHandler);
            }
            if (this.fallbackTimeoutId) {
              clearTimeout(this.fallbackTimeoutId);
              this.fallbackTimeoutId = null;
            }
            this.completeCaption(caption, resolve);
          }
        }
      };

      this.eventBus.on('tts:complete', this.ttsCompletionHandler);

      // Listen for TTS start to detect if TTS is actually being used for this caption
      ttsStartHandler = (payload: { captionId?: string }) => {
        if (payload.captionId === this.currentCaptionId) {
          ttsStarted = true;
        }
      };
      this.eventBus.on('tts:start', ttsStartHandler);

      // Set up fallback timeout with smart delay:
      // - If TTS starts (enabled), use 60 seconds as safety net (TTS should complete much sooner)
      // - If TTS doesn't start (disabled), use caption duration as fallback
      // Check after 300ms if TTS has started to determine which timeout to use
      setTimeout(() => {
        if (!resolved) {
          const fallbackDelay = ttsStarted ? 60000 : caption.duration;
          
          // Clear any existing timeout
          if (this.fallbackTimeoutId) {
            clearTimeout(this.fallbackTimeoutId);
          }
          
          // Set appropriate fallback timeout
          this.fallbackTimeoutId = setTimeout(() => {
            if (!resolved) {
              resolved = true;
              if (ttsStartHandler) {
                this.eventBus.off('tts:start', ttsStartHandler);
              }
              this.cleanupCompletionHandler();
              this.completeCaption(caption, resolve);
            }
          }, fallbackDelay);
        }
      }, 300);
    });
  }

  /**
   * Complete the current caption and resolve the promise
   * @param caption - The caption to complete
   * @param resolve - The resolve function for the promise
   * @param emitEvent - Whether to emit caption:complete event (default: true)
   */
  private completeCaption(caption: Caption, resolve: (value: boolean) => void, emitEvent: boolean = true): void {
    // Clear fallback timeout
    if (this.fallbackTimeoutId) {
      clearTimeout(this.fallbackTimeoutId);
      this.fallbackTimeoutId = null;
    }

    // Emit caption:complete event if requested
    if (emitEvent) {
      this.eventBus.emit('caption:complete', {
        tourId: this.tourId,
        moduleId: this.currentModule!.id,
        captionId: caption.id,
      });
    }

    // Check if there are more captions
    const hasMore = this.currentCaptionIndex + 1 < this.currentModule!.captions.length;
    resolve(hasMore);
  }

  /**
   * Clean up TTS completion handler
   */
  private cleanupCompletionHandler(): void {
    if (this.ttsCompletionHandler) {
      this.eventBus.off('tts:complete', this.ttsCompletionHandler);
      this.ttsCompletionHandler = null;
    }
  }

  /**
   * Pause the current caption
   */
  pause(): void {
    this.scheduler.pause();
  }

  /**
   * Resume the paused caption
   */
  resume(): void {
    this.scheduler.resume();
  }

  /**
   * Reset the caption manager
   */
  reset(): void {
    this.scheduler.cancel();
    this.cleanupCompletionHandler();
    if (this.fallbackTimeoutId) {
      clearTimeout(this.fallbackTimeoutId);
      this.fallbackTimeoutId = null;
    }
    this.currentModule = null;
    this.currentCaptionIndex = -1;
    this.tourId = '';
    this.currentCaptionId = null;
  }

  /**
   * Get the current caption being displayed
   * @returns Current caption or null
   */
  getCurrentCaption(): Caption | null {
    return this.scheduler.getCurrentCaption();
  }

  /**
   * Get elapsed time for current caption
   * @returns Elapsed time in milliseconds
   */
  getElapsedTime(): number {
    return this.scheduler.getElapsedTime();
  }

  /**
   * Get remaining time for current caption
   * @returns Remaining time in milliseconds
   */
  getRemainingTime(): number {
    return this.scheduler.getRemainingTime();
  }

  /**
   * Check if currently paused
   * @returns True if paused, false otherwise
   */
  isPaused(): boolean {
    return this.scheduler.isPausedState();
  }
}

