import type { Caption } from './types.js';

/**
 * Scheduler manages deterministic timing for captions.
 * Ensures minimum durations and supports pause/resume functionality.
 */
export class Scheduler {
  private startTime: number = 0;
  private totalPausedDuration: number = 0;
  private pauseStartTime: number = 0;
  private isPaused: boolean = false;
  private currentTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private currentCaption: Caption | null = null;
  private onCompleteCallback: (() => void) | null = null;

  /**
   * Start scheduling a caption
   * @param caption - Caption to schedule
   * @param onComplete - Callback to execute when caption duration completes
   */
  schedule(caption: Caption, onComplete: () => void): void {
    this.cancel();
    this.currentCaption = caption;
    this.onCompleteCallback = onComplete;

    if (this.startTime === 0) {
      this.startTime = Date.now();
    }

    const duration = caption.duration;
    this.currentTimeoutId = setTimeout(() => {
      if (this.onCompleteCallback) {
        this.onCompleteCallback();
        this.onCompleteCallback = null;
      }
      this.currentCaption = null;
    }, duration);
  }

  /**
   * Pause the current schedule
   */
  pause(): void {
    if (this.isPaused || !this.currentTimeoutId) {
      return;
    }

    this.isPaused = true;
    this.pauseStartTime = Date.now();

    // Clear the current timeout
    if (this.currentTimeoutId) {
      clearTimeout(this.currentTimeoutId);
      this.currentTimeoutId = null;
    }
  }

  /**
   * Resume the paused schedule
   */
  resume(): void {
    if (!this.isPaused || !this.currentCaption || !this.onCompleteCallback) {
      return;
    }

    this.isPaused = false;
    const pausedDuration = Date.now() - this.pauseStartTime;
    this.totalPausedDuration += pausedDuration;

    // Calculate remaining duration
    const elapsed = Date.now() - this.startTime - this.totalPausedDuration;
    const remaining = Math.max(0, this.currentCaption.duration - elapsed);

    if (remaining > 0) {
      this.currentTimeoutId = setTimeout(() => {
        if (this.onCompleteCallback) {
          this.onCompleteCallback();
          this.onCompleteCallback = null;
        }
        this.currentCaption = null;
      }, remaining);
    } else {
      // Duration already exceeded, call immediately
      if (this.onCompleteCallback) {
        this.onCompleteCallback();
        this.onCompleteCallback = null;
      }
      this.currentCaption = null;
    }
  }

  /**
   * Cancel the current schedule
   */
  cancel(): void {
    if (this.currentTimeoutId) {
      clearTimeout(this.currentTimeoutId);
      this.currentTimeoutId = null;
    }
    this.currentCaption = null;
    this.onCompleteCallback = null;
  }

  /**
   * Reset the scheduler to initial state
   */
  reset(): void {
    this.cancel();
    this.startTime = 0;
    this.totalPausedDuration = 0;
    this.pauseStartTime = 0;
    this.isPaused = false;
  }

  /**
   * Get elapsed time since start (excluding paused time)
   * @returns Elapsed time in milliseconds
   */
  getElapsedTime(): number {
    if (this.startTime === 0) {
      return 0;
    }

    const now = Date.now();
    const currentPausedDuration = this.isPaused
      ? now - this.pauseStartTime
      : 0;

    return now - this.startTime - this.totalPausedDuration - currentPausedDuration;
  }

  /**
   * Get remaining time for current caption
   * @returns Remaining time in milliseconds, or 0 if no caption scheduled
   */
  getRemainingTime(): number {
    if (!this.currentCaption) {
      return 0;
    }

    const elapsed = this.getElapsedTime();
    return Math.max(0, this.currentCaption.duration - elapsed);
  }

  /**
   * Check if scheduler is currently paused
   * @returns True if paused, false otherwise
   */
  isPausedState(): boolean {
    return this.isPaused;
  }

  /**
   * Get the current caption being scheduled
   * @returns Current caption or null
   */
  getCurrentCaption(): Caption | null {
    return this.currentCaption;
  }
}

