import type { EventBus } from './EventBus.js';

/**
 * CountdownTimer displays a countdown before tour starts.
 * Inspired by Screenity's countdown feature.
 */
export class CountdownTimer {
  private container: HTMLElement | null = null;
  private countdownValue: number = 3;
  private enabled: boolean = true;

  constructor(_eventBus: EventBus, enabled: boolean = true) {
    this.enabled = enabled;
  }

  /**
   * Check if countdown timer is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined';
  }

  /**
   * Start countdown before tour starts
   * @param seconds - Number of seconds to countdown (default: 3)
   * @returns Promise that resolves when countdown completes
   */
  async start(seconds: number = this.countdownValue): Promise<void> {
    if (!this.enabled || !CountdownTimer.isSupported()) {
      return Promise.resolve();
    }

    this.countdownValue = Math.max(1, Math.min(10, seconds));
    this.createContainer();

    return new Promise<void>((resolve) => {
      let current = this.countdownValue;
      
      const updateDisplay = () => {
        if (!this.container) {
          resolve();
          return;
        }

        if (current > 0) {
          this.container.textContent = current.toString();
          this.container.style.opacity = '1';
          this.container.style.transform = 'scale(1)';
          
          // Animate countdown
          setTimeout(() => {
            if (this.container) {
              this.container.style.opacity = '0.5';
              this.container.style.transform = 'scale(0.8)';
            }
          }, 200);
          
          current--;
          setTimeout(updateDisplay, 1000);
        } else {
          // Show "Go!" or "Start!"
          if (this.container) {
            this.container.textContent = 'Go!';
            this.container.style.opacity = '1';
            this.container.style.transform = 'scale(1.2)';
          }
          
          setTimeout(() => {
            this.hide();
            resolve();
          }, 500);
        }
      };

      updateDisplay();
    });
  }

  /**
   * Create the countdown container
   */
  private createContainer(): void {
    this.hide(); // Remove existing if any
    
    this.container = document.createElement('div');
    this.container.id = 'tour-countdown-timer';
    this.container.style.position = 'fixed';
    this.container.style.top = '50%';
    this.container.style.left = '50%';
    this.container.style.transform = 'translate(-50%, -50%)';
    this.container.style.width = '120px';
    this.container.style.height = '120px';
    this.container.style.borderRadius = '50%';
    this.container.style.backgroundColor = 'rgba(59, 130, 246, 0.95)';
    this.container.style.color = '#ffffff';
    this.container.style.display = 'flex';
    this.container.style.alignItems = 'center';
    this.container.style.justifyContent = 'center';
    this.container.style.fontSize = '64px';
    this.container.style.fontWeight = 'bold';
    this.container.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    this.container.style.zIndex = '10002';
    this.container.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.3)';
    this.container.style.transition = 'opacity 0.3s, transform 0.3s';
    this.container.style.pointerEvents = 'none';
    
    document.body.appendChild(this.container);
  }

  /**
   * Hide the countdown timer
   */
  private hide(): void {
    if (this.container) {
      this.container.remove();
      this.container = null;
    }
  }

  /**
   * Enable or disable countdown timer
   * @param enabled - Whether to enable
   */
  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  /**
   * Check if countdown is enabled
   * @returns True if enabled
   */
  isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Destroy the countdown timer
   */
  destroy(): void {
    this.hide();
  }
}

