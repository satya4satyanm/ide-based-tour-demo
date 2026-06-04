/**
 * Core type definitions for the tour runtime.
 * All types are framework-agnostic and use only browser APIs.
 */

/**
 * Tour lifecycle states
 */
export type TourState = 
  | 'IDLE'
  | 'INITIALIZED'
  | 'RUNNING'
  | 'PAUSED'
  | 'COMPLETED'
  | 'STOPPED';

/**
 * Caption with approval requirements
 */
export interface Caption {
  /** Unique identifier for the caption */
  id: string;
  /** Human-written caption text */
  text: string;
  /** Target element selector (CSS selector) */
  targetSelector?: string;
  /** Minimum display duration in milliseconds */
  duration: number;
  /** Whether this caption has been approved by a human */
  approved: boolean;
  /** Optional: who approved this caption */
  approvedBy?: string;
  /** Optional: when this caption was approved (ISO 8601 string) */
  approvedAt?: string;
  /** Optional: CSS class names to apply to the caption container */
  className?: string;
  /** Optional: position relative to target element */
  position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  /** Optional: zoom level for this caption (1.0 to 5.0) */
  zoomLevel?: number;
  /** Optional: enable cursor tracking for this caption */
  trackCursor?: boolean;
  /** Optional: wait for this selector to be visible before showing the caption */
  waitForSelector?: string;
  /** Optional: timeout in ms when waiting for waitForSelector (default: 5000) */
  waitTimeout?: number;
  /** Optional: highlight options for this step */
  highlight?: {
    /** Pulse animation on the highlight overlay (default: false) */
    pulse?: boolean;
    /** Dim the rest of the page (spotlight effect) (default: false) */
    dimRestOfPage?: boolean;
    /** Show arrow pointing to target (default: false) */
    arrow?: boolean;
  };
  /** Optional: input field filling configuration */
  fillInput?: {
    /** Selector for the input field to fill (if different from targetSelector) */
    selector?: string;
    /** Value to fill into the input field */
    value: string;
    /** Animation speed in milliseconds (default: 50ms per character) */
    animationSpeed?: number;
    /** Whether to trigger input events (input, change) after filling */
    triggerEvents?: boolean;
    /** Whether to focus the input field before filling */
    focus?: boolean;
    /** Whether to clear the input before filling */
    clearFirst?: boolean;
  };
  /** Optional: select/dropdown - set option by value or index */
  fillSelect?: {
    selector?: string;
    /** Option value (value attribute) or label text */
    value?: string;
    /** Option index (0-based) if value not used */
    index?: number;
    triggerEvents?: boolean;
  };
  /** Optional: checkbox - check or uncheck */
  fillCheckbox?: {
    selector?: string;
    checked: boolean;
    triggerEvents?: boolean;
  };
  /** Optional: radio - select by value or index */
  fillRadio?: {
    selector?: string;
    value?: string;
    index?: number;
    triggerEvents?: boolean;
  };
  /** Optional: action to perform (click button, API call, etc.) */
  action?: {
    /** Type of action */
    type: 'click' | 'api';
    /** Selector for element to click (for click actions) */
    selector?: string;
    /** API call configuration (for api actions) */
    apiCall?: {
      /** Display name for the API call */
      name: string;
      /** API endpoint URL */
      url: string;
      /** HTTP method (default: GET) */
      method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
      /** Delay before API call in milliseconds (default: 1000) */
      delay?: number;
      /** Mock response data */
      response?: any;
      /** Duration to display result in milliseconds (default: 3000) */
      displayDuration?: number;
    };
    /** Delay before action in milliseconds */
    delay?: number;
    /** Wait time after action in milliseconds */
    waitAfter?: number;
    /** Show ripple effect on click (default: true) */
    showRipple?: boolean;
    /** Use simulated cursor (move to element then click) for demo recording (default: use settings) */
    useSimulatedCursor?: boolean;
  };
  /** Optional: read text from an element AFTER caption completes and generate audio for it */
  readText?: {
    /** CSS selector for the element to read text from */
    selector: string;
    /** Whether to include text from child elements (default: true) */
    includeChildren?: boolean;
    /** Whether to trim whitespace (default: true) */
    trim?: boolean;
    /** Whether to wait for element to appear (default: false) */
    waitForElement?: boolean;
    /** Timeout for waiting for element in milliseconds (default: 5000) */
    timeout?: number;
    /** Prefix text to add before the read text */
    prefix?: string;
    /** Suffix text to add after the read text */
    suffix?: string;
    /** Whether to generate and play audio for the read text (default: true) */
    generateAudio?: boolean;
  };
}

/**
 * Tour module containing a sequence of captions
 */
export interface TourModule {
  /** Unique identifier for the module */
  id: string;
  /** Human-readable module name */
  name: string;
  /** Optional: route/URL to navigate to before starting this module */
  route?: string;
  /** Optional: selector to wait for after navigation */
  waitForSelector?: string;
  /** Optional: timeout in milliseconds for waiting for selector */
  waitTimeout?: number;
  /** Sequence of captions to display */
  captions: Caption[];
  /** Optional: CSS class names to apply to the module container */
  className?: string;
}

/**
 * Complete tour configuration
 */
export interface TourConfig {
  /** Unique identifier for the tour */
  id: string;
  /** Human-readable tour name */
  name: string;
  /** Version of the tour config format */
  version: string;
  /** Sequence of modules to execute */
  modules: TourModule[];
  /** Optional: global CSS class names */
  className?: string;
  /** Optional: global settings */
  settings?: {
    /** Default minimum caption duration in milliseconds */
    defaultCaptionDuration?: number;
    /** Default navigation wait timeout in milliseconds */
    defaultWaitTimeout?: number;
    /** Enable cursor tracking */
    enableCursorTracking?: boolean;
    /** Enable countdown timer before tour starts */
    enableCountdown?: boolean;
    /** Countdown seconds (default: 3) */
    countdownSeconds?: number;
    /** Enable zoom functionality */
    enableZoom?: boolean;
    /** Use simulated cursor for click actions (move cursor to target then click) - good for demo video */
    enableSimulatedCursor?: boolean;

    /**
     * Optional UI customization settings (framework-agnostic).
     * These affect only the default overlay renderer (`TourUIRenderer`).
     */
    ui?: {
      /**
       * CSS variables to apply to the tour UI root element.
       * Keys may be provided with or without the leading `--`.
       *
       * Common variables:
       * - `--tour-font-family`
       * - `--tour-caption-bg`, `--tour-caption-color`
       * - `--tour-module-bg`, `--tour-module-color`
       * - `--tour-watermark-bg`, `--tour-watermark-color`
       */
      cssVariables?: Record<string, string>;

      /**
       * Watermark configuration (useful for "free tier" style demos).
       * Disabled by default for backwards compatibility.
       */
      watermark?: {
        /** Whether to show the watermark (default: false) */
        enabled?: boolean;
        /** Watermark text (default: "Generated with IDE Tour Demo") */
        text?: string;
        /** Watermark position (default: "bottom-right") */
        position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
        /** Watermark opacity (0-1, default: 0.75) */
        opacity?: number;
      };

      /** Show step numbers e.g. "Step 2 of 5" (default: false) */
      showStepNumbers?: boolean;
      /** Show progress bar (default: false) */
      showProgressBar?: boolean;
    };
  };
}

/**
 * Event map for typed event bus
 */
export interface TourEventMap {
  /** Tour initialization event */
  'tour:init': { tourId: string; config: TourConfig };
  /** Tour start event */
  'tour:start': { tourId: string };
  /** Tour pause event */
  'tour:pause': { tourId: string };
  /** Tour resume event */
  'tour:resume': { tourId: string };
  /** Tour stop event */
  'tour:stop': { tourId: string };
  /** Tour complete event */
  'tour:complete': { tourId: string };
  /** Tour restart event (when restarting from completed state) */
  'tour:restart': { tourId: string };
  /** Module start event */
  'module:start': { tourId: string; moduleId: string; module: TourModule };
  /** Module complete event */
  'module:complete': { tourId: string; moduleId: string };
  /** Caption show event */
  'caption:show': { tourId: string; moduleId: string; captionId: string; caption: Caption; stepIndex?: number; stepTotal?: number };
  /** Caption complete event */
  'caption:complete': { tourId: string; moduleId: string; captionId: string };
  /** Error event */
  'error': { tourId?: string; error: Error; context?: Record<string, unknown> };
  /** Video recording start event */
  'video:start': { recording: boolean };
  /** Video recording stop event */
  'video:stop': { recording: boolean };
  /** Video export event */
  'video:export': { fileName: string; blob: Blob };
  /** Video warning event */
  'video:warning': { message: string };
  /** Text-to-speech start event */
  'tts:start': { captionId?: string };
  /** TTS audio capture ready event */
  'tts:audio:capture:ready': {};
  /** Text-to-speech completion event */
  'tts:complete': { captionId?: string };
  /** Cursor click event */
  'cursor:click': { x: number; y: number; button: number };
  /** Zoom start event */
  'zoom:start': { selector: string; level: number };
  /** Zoom end event */
  'zoom:end': {};
  /** Countdown start event */
  'countdown:start': { seconds: number };
  /** Countdown complete event */
  'countdown:complete': {};
  /** Annotation created event */
  'annotation:created': { tool: string; x: number; y: number; endX: number; endY: number };
  /** Annotation cleared event */
  'annotation:cleared': {};
  /** Blur applied event */
  'blur:applied': { selector: string; blurId: string; intensity: number };
  /** Blur removed event */
  'blur:removed': { selector: string; blurId: string };
  /** Blur cleared event */
  'blur:cleared': {};
  /** Audio mixer ready event */
  'audio:mixer:ready': {};
  /** Background music loaded event */
  'audio:music:loaded': { url: string };
  /** Input field fill start event */
  'input:fill:start': { selector: string; value: string };
  /** Input field fill complete event */
  'input:fill:complete': { selector: string; value: string };
  /** Input field fill error event */
  'input:fill:error': { selector: string; error: Error };
  /** Action click start event */
  'action:click:start': { selector: string };
  /** Action click complete event */
  'action:click:complete': { selector: string };
  /** Action click error event */
  'action:click:error': { selector: string; error: Error };
  /** Action API start event */
  'action:api:start': { name: string; url: string; method: string };
  /** Action API complete event */
  'action:api:complete': { name: string; url: string; method: string; response: any };
  /** Action API error event */
  'action:api:error': { name: string; url: string; method: string; error: Error };
  /** Toast show event */
  'toast:show': { message: string; type: string };
  /** Toast dismiss event */
  'toast:dismiss': { message: string };
  /** Text read start event */
  'text:read:start': { selector: string };
  /** Text read complete event */
  'text:read:complete': { selector: string; text: string };
  /** Text read error event */
  'text:read:error': { selector: string; error: Error };
  /** Text read audio start event */
  'text:read:audio:start': { selector: string; text: string };
  /** Text read audio complete event */
  'text:read:audio:complete': { selector: string; text: string };
}

/**
 * Event handler type
 */
export type EventHandler<T extends keyof TourEventMap> = (payload: TourEventMap[T]) => void;

/**
 * Subscription handle for event listeners
 */
export interface Subscription {
  /** Unsubscribe from the event */
  unsubscribe: () => void;
}

