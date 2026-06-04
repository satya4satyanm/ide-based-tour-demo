import type { TourConfig, TourState, TourModule } from './types.js';
import { EventBus } from './EventBus.js';
import { Navigator } from './Navigator.js';
import { CaptionManager } from './CaptionManager.js';
import { Highlighter } from './Highlighter.js';
import { TourUIRenderer } from './TourUIRenderer.js';
import { VideoRecorder } from './VideoRecorder.js';
import { TextToSpeechManager } from './TextToSpeechManager.js';
import { CursorTracker } from './CursorTracker.js';
import { SimulatedCursor } from './SimulatedCursor.js';
import { CountdownTimer } from './CountdownTimer.js';
import { ZoomManager } from './ZoomManager.js';
import { InputFiller } from './InputFiller.js';
import { ActionManager } from './ActionManager.js';
import { ToastManager } from './ToastManager.js';
import { TextReader } from './TextReader.js';

/**
 * TourEngine is the main orchestrator for tour execution.
 * Manages tour lifecycle, validates config, enforces approval, and coordinates modules.
 */
export class TourEngine {
  private config: TourConfig | null = null;
  private state: TourState = 'IDLE';
  private eventBus: EventBus;
  private navigator: Navigator;
  private captionManager: CaptionManager;
  private highlighter: Highlighter;
  private uiRenderer: TourUIRenderer | null = null;
  private videoRecorder: VideoRecorder | null = null;
  private textToSpeech: TextToSpeechManager | null = null;
  private cursorTracker: CursorTracker | null = null;
  private simulatedCursor: SimulatedCursor | null = null;
  private countdownTimer: CountdownTimer | null = null;
  private zoomManager: ZoomManager | null = null;
  private inputFiller: InputFiller;
  private actionManager: ActionManager;
  private toastManager: ToastManager;
  private textReader: TextReader;
  private currentModuleIndex: number = -1;
  private tourId: string = '';
  private enableUI: boolean = true;

  constructor(eventBus?: EventBus, enableUI: boolean = true) {
    this.eventBus = eventBus ?? new EventBus();
    this.navigator = new Navigator();
    this.captionManager = new CaptionManager(
      this.eventBus,
      (selector: string, timeout: number) => this.navigator.waitForSelector(selector, timeout)
    );
    this.highlighter = new Highlighter();
    this.inputFiller = new InputFiller(this.eventBus);
    this.toastManager = new ToastManager(this.eventBus);
    this.textReader = new TextReader(this.eventBus);
    this.actionManager = new ActionManager(this.eventBus, this.toastManager);
    this.enableUI = enableUI;
    
    // Set up event-driven highlighting
    this.setupHighlighting();
    
    // Set up UI renderer if enabled
    if (this.enableUI) {
      this.uiRenderer = new TourUIRenderer(this.eventBus);
    }
    
    // Set up text-to-speech by default (can be disabled)
    // Enable audio capture so TTS can be recorded in video
    if (TextToSpeechManager.isSupported()) {
      this.textToSpeech = new TextToSpeechManager(this.eventBus, true, true);
    }
    
    // Set up countdown timer
    this.countdownTimer = new CountdownTimer(this.eventBus, true);
    
    // Set up zoom manager (disabled by default)
    if (ZoomManager.isSupported()) {
      this.zoomManager = new ZoomManager(this.eventBus, false);
    }
    
    // Set up cursor tracker (disabled by default)
    if (CursorTracker.isSupported()) {
      this.cursorTracker = new CursorTracker(this.eventBus, false);
    }
    if (SimulatedCursor.isSupported()) {
      this.simulatedCursor = new SimulatedCursor(this.eventBus);
    }
  }

  /**
   * Set up event listeners for automatic highlighting
   */
  private setupHighlighting(): void {
    // Highlight element when caption is shown
    this.eventBus.on('caption:show', async (payload) => {
      const caption = payload.caption;
      const highlightOpts = caption.highlight
        ? {
            pulse: caption.highlight.pulse,
            dimRestOfPage: caption.highlight.dimRestOfPage,
            arrow: caption.highlight.arrow,
          }
        : undefined;

      if (caption.targetSelector) {
        this.highlighter.highlight(caption.targetSelector, caption.className, highlightOpts);

        // Apply zoom if specified
        if (caption.zoomLevel && this.zoomManager) {
          this.zoomManager.zoomToElement(caption.targetSelector, caption.zoomLevel);
        }

        // Move simulated cursor to the focused element when enabled
        if (this.config?.settings?.enableSimulatedCursor && this.simulatedCursor) {
          this.highlighter.setCursorOnTarget(false);
          try {
            await this.simulatedCursor.moveTo(caption.targetSelector);
            this.highlighter.setCursorOnTarget(true);
          } catch (e) {
            console.warn('Simulated cursor move failed:', e);
          }
        }
      }

      // Enable cursor tracking for this caption if specified
      if (caption.trackCursor && this.cursorTracker) {
        this.cursorTracker.setShowCursor(true);
        this.cursorTracker.setShowClicks(true);
      }

      // Fill input field if specified
      if (caption.fillInput) {
        const inputSelector = caption.fillInput.selector || caption.targetSelector;
        if (inputSelector) {
          try {
            await this.inputFiller.fillInput(
              inputSelector,
              caption.fillInput.value,
              {
                animationSpeed: caption.fillInput.animationSpeed,
                triggerEvents: caption.fillInput.triggerEvents,
                focus: caption.fillInput.focus,
                clearFirst: caption.fillInput.clearFirst,
              }
            );
          } catch (error) {
            console.warn('Failed to fill input field:', error);
          }
        }
      }

      // Select/dropdown if specified
      if (caption.fillSelect) {
        const sel = caption.fillSelect.selector || caption.targetSelector;
        if (sel) {
          try {
            await this.inputFiller.fillSelect(sel, {
              value: caption.fillSelect.value,
              index: caption.fillSelect.index,
              triggerEvents: caption.fillSelect.triggerEvents,
            });
          } catch (error) {
            console.warn('Failed to fill select:', error);
          }
        }
      }

      // Checkbox if specified
      if (caption.fillCheckbox) {
        const sel = caption.fillCheckbox.selector || caption.targetSelector;
        if (sel) {
          try {
            await this.inputFiller.fillCheckbox(sel, caption.fillCheckbox.checked, {
              triggerEvents: caption.fillCheckbox.triggerEvents,
            });
          } catch (error) {
            console.warn('Failed to set checkbox:', error);
          }
        }
      }

      // Radio if specified
      if (caption.fillRadio) {
        const sel = caption.fillRadio.selector || caption.targetSelector;
        if (sel) {
          try {
            await this.inputFiller.fillRadio(sel, {
              value: caption.fillRadio.value,
              index: caption.fillRadio.index,
              triggerEvents: caption.fillRadio.triggerEvents,
            });
          } catch (error) {
            console.warn('Failed to set radio:', error);
          }
        }
      }

      // Perform action if specified
      if (caption.action) {
        try {
          if (caption.action.type === 'click' && caption.action.selector) {
            const useSimulated =
              caption.action.useSimulatedCursor ?? this.config?.settings?.enableSimulatedCursor ?? false;
            if (useSimulated && this.simulatedCursor) {
              this.highlighter.setCursorOnTarget(false);
              await this.simulatedCursor.moveToAndClick(caption.action.selector, { performClick: false });
              this.highlighter.setCursorOnTarget(true);
            }
            await this.actionManager.clickElement(caption.action.selector, {
              delay: caption.action.delay,
              waitAfter: caption.action.waitAfter,
              showRipple: caption.action.showRipple !== false,
            });
          } else if (caption.action.type === 'api' && caption.action.apiCall) {
            await this.actionManager.simulateAPICall(caption.action.apiCall);
          }
        } catch (error) {
          console.warn('Failed to perform action:', error);
        }
      }
    });

    // Handle text reading AFTER caption completes
    this.eventBus.on('caption:complete', async (payload) => {
      // Get the current module to find the completed caption
      const currentModule = this.getCurrentModule();
      if (!currentModule) {
        this.highlighter.clear();
        if (this.zoomManager) {
          this.zoomManager.clear();
        }
        return;
      }
      
      // Find the completed caption
      const completedCaption = currentModule.captions.find(c => c.id === payload.captionId);
      
      // If caption has readText, read it AFTER caption completes
      if (completedCaption?.readText) {
        try {
          const readText = await this.textReader.readText(
            completedCaption.readText.selector,
            {
              includeChildren: completedCaption.readText.includeChildren,
              trim: completedCaption.readText.trim,
              waitForElement: completedCaption.readText.waitForElement,
              timeout: completedCaption.readText.timeout,
            }
          );
          
          // Build final text with prefix/suffix
          const prefix = completedCaption.readText.prefix || '';
          const suffix = completedCaption.readText.suffix || '';
          const finalText = `${prefix}${readText}${suffix}`.trim();
          
          // Play pre-generated audio file for read text if enabled (default: true)
          if (completedCaption.readText.generateAudio !== false && this.textToSpeech && finalText) {
            // Emit audio start event
            this.eventBus.emit('text:read:audio:start', {
              selector: completedCaption.readText.selector,
              text: finalText,
            });
            
            // Look for pre-generated audio file (format: {caption-id}-readtext)
            const readTextAudioId = `${completedCaption.id}-readtext`;
            const readTextAudioFileMap = this.textToSpeech.getReadTextAudioFileMap();
            const readTextAudioFilePath = readTextAudioFileMap?.[readTextAudioId];
            
            if (readTextAudioFilePath) {
              // Play pre-generated audio file
              await this.textToSpeech.playReadTextAudioFile(readTextAudioFilePath, readTextAudioId);
              // Emit completion event after audio finishes
              this.eventBus.emit('text:read:audio:complete', {
                selector: completedCaption.readText.selector,
                text: finalText,
              });
            } else {
              // Fallback to TTS if audio file not found (for development/debugging)
              console.warn(`ReadText audio file not found for ${readTextAudioId}, falling back to TTS`);
              if (!this.textToSpeech) {
                // If TTS is not available, emit completion immediately
                this.eventBus.emit('text:read:audio:complete', {
                  selector: completedCaption.readText!.selector,
                  text: finalText,
                });
                return;
              }
              await new Promise<void>((resolve) => {
                let resolved = false;
                const audioCompleteHandler = () => {
                  if (!resolved) {
                    resolved = true;
                    this.eventBus.off('tts:complete', audioCompleteHandler);
                    this.eventBus.emit('text:read:audio:complete', {
                      selector: completedCaption.readText!.selector,
                      text: finalText,
                    });
                    resolve();
                  }
                };
                
                this.eventBus.on('tts:complete', audioCompleteHandler);
                // Set currentCaptionId for readText so TTS events have the right ID
                // We'll use a temporary approach: speak the text directly
                // The speak method will handle emitting tts:complete
                if (this.textToSpeech) {
                  this.textToSpeech.speak(finalText);
                }
                
                // Fallback timeout (60 seconds)
                setTimeout(() => {
                  if (!resolved) {
                    resolved = true;
                    this.eventBus.off('tts:complete', audioCompleteHandler);
                    this.eventBus.emit('text:read:audio:complete', {
                      selector: completedCaption.readText!.selector,
                      text: finalText,
                    });
                    resolve();
                  }
                }, 60000);
              });
            }
          }
        } catch (error) {
          console.warn('Failed to read text from element:', error);
        }
      }
      
      // Clear highlight after text reading
      this.highlighter.clear();
      if (this.zoomManager) {
        this.zoomManager.clear();
      }
    });

    // Clear highlight when module completes
    this.eventBus.on('module:complete', () => {
      this.highlighter.clear();
      if (this.zoomManager) {
        this.zoomManager.clear();
      }
    });

    // Clear highlight and simulated cursor when tour stops
    this.eventBus.on('tour:stop', () => {
      this.highlighter.clear();
      if (this.zoomManager) {
        this.zoomManager.clear();
      }
      if (this.cursorTracker) {
        this.cursorTracker.disable();
      }
      if (this.simulatedCursor) {
        this.highlighter.setCursorOnTarget(false);
        this.simulatedCursor.hide();
      }
    });

    this.eventBus.on('tour:complete', () => {
      if (this.simulatedCursor) {
        this.highlighter.setCursorOnTarget(false);
        this.simulatedCursor.hide();
      }
    });
  }

  /**
   * Initialize the tour with a configuration
   * @param config - Tour configuration
   * @throws Error if config is invalid
   */
  initialize(config: TourConfig): void {
    this.validateConfig(config);
    this.config = config;
    this.tourId = config.id;
    this.state = 'INITIALIZED';
    this.currentModuleIndex = -1;

    this.eventBus.emit('tour:init', {
      tourId: this.tourId,
      config: this.config,
    });
  }

  /**
   * Validate tour configuration
   * @param config - Config to validate
   * @throws Error if config is invalid
   */
  private validateConfig(config: TourConfig): void {
    if (!config.id) {
      throw new Error('Tour config must have an id');
    }

    if (!config.name) {
      throw new Error('Tour config must have a name');
    }

    if (!config.version) {
      throw new Error('Tour config must have a version');
    }

    if (!config.modules || config.modules.length === 0) {
      throw new Error('Tour config must have at least one module');
    }

    // Validate all modules
    for (const module of config.modules) {
      this.validateModule(module);
    }
  }

  /**
   * Validate a tour module
   * @param module - Module to validate
   * @throws Error if module is invalid
   */
  private validateModule(module: TourModule): void {
    if (!module.id) {
      throw new Error('Module must have an id');
    }

    if (!module.name) {
      throw new Error(`Module "${module.id}" must have a name`);
    }

    if (!module.captions || module.captions.length === 0) {
      throw new Error(`Module "${module.id}" must have at least one caption`);
    }

    // Validate all captions (approval is checked by CaptionManager)
    for (const caption of module.captions) {
      if (!caption.id) {
        throw new Error(`Caption in module "${module.id}" must have an id`);
      }

      if (!caption.approved) {
        throw new Error(
          `Caption "${caption.id}" in module "${module.id}" is not approved. All captions must have approved: true`
        );
      }
    }
  }

  /**
   * Start the tour
   * @throws Error if tour is not initialized or already running
   */
  async start(): Promise<void> {
    if (!this.config) {
      throw new Error('Tour not initialized. Call initialize() first.');
    }

    if (this.state === 'RUNNING') {
      throw new Error('Tour is already running');
    }

    // Allow restarting from COMPLETED state
    if (this.state === 'COMPLETED') {
      // Reset to initialized state to allow restart
      this.state = 'INITIALIZED';
      this.currentModuleIndex = -1;
      // Reset caption manager
      this.captionManager.reset();
      // Clear highlights
      this.highlighter.clear();
      // Emit restart event
      this.eventBus.emit('tour:restart', {
        tourId: this.tourId,
      });
    }

    // Show countdown if enabled
    const countdownSeconds = this.config.settings?.countdownSeconds ?? 
                            (this.config.settings?.enableCountdown !== false ? 3 : 0);
    if (countdownSeconds > 0 && this.countdownTimer) {
      this.eventBus.emit('countdown:start', { seconds: countdownSeconds });
      await this.countdownTimer.start(countdownSeconds);
      this.eventBus.emit('countdown:complete', {});
    }

    // Enable cursor tracking if configured
    if (this.config.settings?.enableCursorTracking && this.cursorTracker) {
      this.cursorTracker.enable();
    }

    // Enable zoom if configured
    if (this.config.settings?.enableZoom && this.zoomManager) {
      this.zoomManager.setEnabled(true);
    }

    this.state = 'RUNNING';
    this.currentModuleIndex = -1;

    this.eventBus.emit('tour:start', {
      tourId: this.tourId,
    });

    try {
      await this.executeModules();
    } catch (error) {
      this.state = 'STOPPED';
      this.eventBus.emit('error', {
        tourId: this.tourId,
        error: error instanceof Error ? error : new Error(String(error)),
        context: { action: 'start' },
      });
      throw error;
    }
  }

  /**
   * Execute all modules sequentially
   */
  private async executeModules(): Promise<void> {
    if (!this.config) {
      return;
    }

    for (let i = 0; i < this.config.modules.length; i++) {
      // Check if tour was stopped or paused
      if (this.state === 'STOPPED') {
        return;
      }

      if (this.state === 'PAUSED') {
        // Wait for resume
        await this.waitForResume();
      }

      this.currentModuleIndex = i;
      const module = this.config.modules[i];
      await this.executeModule(module);
    }

    // All modules completed
    if (this.state === 'RUNNING') {
      this.state = 'COMPLETED';
      this.eventBus.emit('tour:complete', {
        tourId: this.tourId,
      });
    }
  }

  /**
   * Execute a single module
   * @param module - Module to execute
   */
  private async executeModule(module: TourModule): Promise<void> {
    // Navigate if route is specified
    if (module.route) {
      const waitTimeout = module.waitTimeout ?? this.config?.settings?.defaultWaitTimeout ?? 5000;
      await this.navigator.navigate(module.route, module.waitForSelector, waitTimeout);
    }

    // Emit module:start event
    this.eventBus.emit('module:start', {
      tourId: this.tourId,
      moduleId: module.id,
      module,
    });

    // Clear any existing highlights before starting module
    this.highlighter.clear();
    
    // Clear zoom if active
    if (this.zoomManager) {
      this.zoomManager.clear();
    }

    // Initialize caption manager
    this.captionManager.initialize(this.tourId, module);

    // Execute captions
    let hasMoreCaptions = true;
    while (hasMoreCaptions) {
      // Check if paused
      if (this.state === 'PAUSED') {
        await this.waitForResume();
      }

      // Check if stopped
      if (this.state === 'STOPPED') {
        return;
      }

      // Start next caption (highlighting happens automatically via caption:show event)
      hasMoreCaptions = await this.captionManager.startNextCaption();
    }

    // Clear highlight when module completes (handled by event listener, but ensure cleanup)
    this.highlighter.clear();

    // Emit module:complete event
    this.eventBus.emit('module:complete', {
      tourId: this.tourId,
      moduleId: module.id,
    });
  }

  /**
   * Wait for tour to be resumed from paused state
   */
  private waitForResume(): Promise<void> {
    return new Promise((resolve) => {
      const checkResume = setInterval(() => {
        if (this.state === 'RUNNING') {
          clearInterval(checkResume);
          resolve();
        } else if (this.state === 'STOPPED') {
          clearInterval(checkResume);
          resolve();
        }
      }, 50);
    });
  }

  /**
   * Pause the tour
   * @throws Error if tour is not running
   */
  pause(): void {
    if (this.state !== 'RUNNING') {
      throw new Error(`Cannot pause tour in state: ${this.state}`);
    }

    this.state = 'PAUSED';
    this.captionManager.pause();
    // Pause speech if TTS is enabled
    if (this.textToSpeech) {
      this.textToSpeech.pause();
    }
    // Keep highlight visible when paused

    this.eventBus.emit('tour:pause', {
      tourId: this.tourId,
    });
  }

  /**
   * Resume the paused tour
   * @throws Error if tour is not paused
   */
  resume(): void {
    if (this.state !== 'PAUSED') {
      throw new Error(`Cannot resume tour in state: ${this.state}`);
    }

    this.state = 'RUNNING';
    this.captionManager.resume();
    // Resume speech if TTS is enabled
    if (this.textToSpeech) {
      this.textToSpeech.resume();
    }

    this.eventBus.emit('tour:resume', {
      tourId: this.tourId,
    });
  }

  /**
   * Stop the tour
   */
  stop(): void {
    if (this.state === 'STOPPED' || this.state === 'COMPLETED') {
      return;
    }

    this.state = 'STOPPED';
    this.captionManager.reset();
    // Clear highlight (also handled by event listener, but ensure immediate cleanup)
    this.highlighter.clear();
    // Stop any ongoing speech
    if (this.textToSpeech) {
      this.textToSpeech.stop();
    }
    // Disable cursor tracking
    if (this.cursorTracker) {
      this.cursorTracker.disable();
    }
    // Clear zoom
    if (this.zoomManager) {
      this.zoomManager.clear();
    }

    this.eventBus.emit('tour:stop', {
      tourId: this.tourId,
    });
  }

  /**
   * Get the current tour state
   * @returns Current state
   */
  getState(): TourState {
    return this.state;
  }

  /**
   * Get the current module being executed
   * @returns Current module or null
   */
  getCurrentModule(): TourModule | null {
    if (!this.config || this.currentModuleIndex < 0) {
      return null;
    }
    return this.config.modules[this.currentModuleIndex] ?? null;
  }

  /**
   * Get the event bus instance
   * @returns Event bus
   */
  getEventBus(): EventBus {
    return this.eventBus;
  }

  /**
   * Get the tour configuration
   * @returns Tour config or null
   */
  getConfig(): TourConfig | null {
    return this.config;
  }

  /**
   * Get the highlighter instance
   * @returns Highlighter instance
   */
  getHighlighter(): Highlighter {
    return this.highlighter;
  }

  /**
   * Get the UI renderer instance
   * @returns UI renderer instance or null if disabled
   */
  getUIRenderer(): TourUIRenderer | null {
    return this.uiRenderer;
  }

  /**
   * Enable or disable UI rendering
   * @param enable - Whether to enable UI rendering
   */
  setUIEnabled(enable: boolean): void {
    if (enable && !this.uiRenderer) {
      this.uiRenderer = new TourUIRenderer(this.eventBus);
      this.enableUI = true;
    } else if (!enable && this.uiRenderer) {
      this.uiRenderer.destroy();
      this.uiRenderer = null;
      this.enableUI = false;
    }
  }

  /**
   * Enable or disable video recording
   * Video recording will automatically start when tour starts and export when tour completes
   * @param enable - Whether to enable video recording
   * @param options - Optional video recording options
   */
  setVideoRecordingEnabled(
    enable: boolean,
    options?: {
      videoFileName?: string;
      mimeType?: string;
      videoBitsPerSecond?: number;
      includeMicrophone?: boolean;
      captureSystemAudio?: boolean; // Deprecated: Tab audio is now used instead of system audio
      backgroundMusicUrl?: string;
      backgroundMusicVolume?: number;
    }
  ): void {
    if (enable && !this.videoRecorder) {
      if (!VideoRecorder.isSupported()) {
        throw new Error(
          'Video recording is not supported in this browser. Please use a modern browser that supports MediaRecorder API.'
        );
      }
      this.videoRecorder = new VideoRecorder(this.eventBus, true);
      if (options) {
        this.videoRecorder.setRecordingOptions(options);
      }
      
      // Set TTS audio stream if available
      // The audio stream from Web Audio API will contain TTS audio when routed through audioElement
      if (this.textToSpeech) {
        const ttsStream = this.textToSpeech.getAudioStream();
        if (ttsStream) {
          this.videoRecorder.setTTSAudioStream(ttsStream);
          console.log('✅ TTS audio stream connected to video recorder');
          console.log('✅ TTS audio will be captured via tab audio when recording');
        } else {
          console.log('ℹ️ TTS audio stream not available (will use tab audio capture)');
        }
      }
    } else if (!enable && this.videoRecorder) {
      this.videoRecorder.destroy();
      this.videoRecorder = null;
    }
  }

  /**
   * Get the video recorder instance
   * @returns Video recorder instance or null if disabled
   */
  getVideoRecorder(): VideoRecorder | null {
    return this.videoRecorder;
  }

  /**
   * Enable or disable text-to-speech for captions
   * Text-to-speech will automatically speak captions when they are shown
   * @param enable - Whether to enable text-to-speech
   * @param options - Optional TTS options
   */
  setTextToSpeechEnabled(
    enable: boolean,
    options?: {
      rate?: number;
      pitch?: number;
      volume?: number;
    }
  ): void {
    if (enable && !this.textToSpeech) {
      if (!TextToSpeechManager.isSupported()) {
        throw new Error(
          'Text-to-speech is not supported in this browser. Please use a modern browser that supports Speech Synthesis API.'
        );
      }
      this.textToSpeech = new TextToSpeechManager(this.eventBus, true);
      
      if (options) {
        if (options.rate !== undefined) {
          this.textToSpeech.setRate(options.rate);
        }
        if (options.pitch !== undefined) {
          this.textToSpeech.setPitch(options.pitch);
        }
        if (options.volume !== undefined) {
          this.textToSpeech.setVolume(options.volume);
        }
      }
    } else if (!enable && this.textToSpeech) {
      this.textToSpeech.destroy();
      this.textToSpeech = null;
    } else if (enable && this.textToSpeech && options) {
      // Update options for existing TTS instance
      if (options.rate !== undefined) {
        this.textToSpeech.setRate(options.rate);
      }
      if (options.pitch !== undefined) {
        this.textToSpeech.setPitch(options.pitch);
      }
      if (options.volume !== undefined) {
        this.textToSpeech.setVolume(options.volume);
      }
    }
  }

  /**
   * Get the text-to-speech manager instance
   * @returns TTS manager instance or null if disabled
   */
  getTextToSpeechManager(): TextToSpeechManager | null {
    return this.textToSpeech;
  }

  /**
   * Enable or disable cursor tracking
   * @param enable - Whether to enable cursor tracking
   */
  setCursorTrackingEnabled(enable: boolean): void {
    if (enable && !this.cursorTracker) {
      if (!CursorTracker.isSupported()) {
        throw new Error('Cursor tracking is not supported in this browser.');
      }
      this.cursorTracker = new CursorTracker(this.eventBus, true);
    } else if (!enable && this.cursorTracker) {
      this.cursorTracker.disable();
    }
  }

  /**
   * Get the cursor tracker instance
   * @returns Cursor tracker instance or null if disabled
   */
  getCursorTracker(): CursorTracker | null {
    return this.cursorTracker;
  }

  /**
   * Get the simulated cursor instance (for demo video recording)
   * @returns Simulated cursor instance or null
   */
  getSimulatedCursor(): SimulatedCursor | null {
    return this.simulatedCursor;
  }

  /**
   * Enable or disable countdown timer
   * @param enable - Whether to enable countdown timer
   */
  setCountdownEnabled(enable: boolean): void {
    if (this.countdownTimer) {
      this.countdownTimer.setEnabled(enable);
    }
  }

  /**
   * Get the countdown timer instance
   * @returns Countdown timer instance or null
   */
  getCountdownTimer(): CountdownTimer | null {
    return this.countdownTimer;
  }

  /**
   * Enable or disable zoom functionality
   * @param enable - Whether to enable zoom
   */
  setZoomEnabled(enable: boolean): void {
    if (enable && !this.zoomManager) {
      if (!ZoomManager.isSupported()) {
        throw new Error('Zoom is not supported in this browser.');
      }
      this.zoomManager = new ZoomManager(this.eventBus, true);
    } else if (!enable && this.zoomManager) {
      this.zoomManager.setEnabled(false);
    }
  }

  /**
   * Get the zoom manager instance
   * @returns Zoom manager instance or null if disabled
   */
  getZoomManager(): ZoomManager | null {
    return this.zoomManager;
  }

  /**
   * Get the input filler instance
   * @returns Input filler instance
   */
  getInputFiller(): InputFiller {
    return this.inputFiller;
  }

  /**
   * Get the action manager instance
   * @returns Action manager instance
   */
  getActionManager(): ActionManager {
    return this.actionManager;
  }

  /**
   * Get the toast manager instance
   * @returns Toast manager instance
   */
  getToastManager(): ToastManager {
    return this.toastManager;
  }

  /**
   * Get the text reader instance
   * @returns Text reader instance
   */
  getTextReader(): TextReader {
    return this.textReader;
  }
}

