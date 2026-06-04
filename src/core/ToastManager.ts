import { EventBus } from './EventBus.js';

/**
 * ToastManager displays non-blocking toast notifications during tours.
 * Replaces browser alerts with elegant toast messages.
 */
export class ToastManager {
  private eventBus: EventBus;
  private toastContainer: HTMLElement | null = null;
  private activeToasts: Set<HTMLElement> = new Set();

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.createToastContainer();
  }

  /**
   * Create the toast container
   */
  private createToastContainer(): void {
    if (typeof document === 'undefined') {
      return;
    }

    this.toastContainer = document.createElement('div');
    this.toastContainer.id = 'tour-toast-container';
    this.toastContainer.style.position = 'fixed';
    this.toastContainer.style.top = '20px';
    this.toastContainer.style.left = '50%';
    this.toastContainer.style.transform = 'translateX(-50%)';
    this.toastContainer.style.zIndex = '10002';
    this.toastContainer.style.pointerEvents = 'none';
    document.body.appendChild(this.toastContainer);
  }

  /**
   * Check if toast is supported
   * @returns True if supported
   */
  static isSupported(): boolean {
    return typeof document !== 'undefined';
  }

  /**
   * Show a toast message
   * @param message - Message to display
   * @param options - Toast options
   */
  show(message: string, options?: {
    duration?: number;
    type?: 'success' | 'info' | 'warning' | 'error';
    position?: 'top' | 'bottom';
  }): void {
    if (!this.toastContainer) {
      return;
    }

    const {
      duration = 3000,
      type = 'info',
    } = options || {};

    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'tour-toast';
    
    const colors = {
      success: { bg: 'rgba(16, 185, 129, 0.95)', border: '#10b981' },
      info: { bg: 'rgba(59, 130, 246, 0.95)', border: '#3b82f6' },
      warning: { bg: 'rgba(245, 158, 11, 0.95)', border: '#f59e0b' },
      error: { bg: 'rgba(239, 68, 68, 0.95)', border: '#ef4444' },
    };

    const color = colors[type];

    // Set toast styles
    toast.style.position = 'relative';
    toast.style.backgroundColor = color.bg;
    toast.style.color = '#ffffff';
    toast.style.padding = '12px 20px';
    toast.style.borderRadius = '8px';
    toast.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.3)';
    toast.style.marginBottom = '10px';
    toast.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    toast.style.fontSize = '14px';
    toast.style.fontWeight = '500';
    toast.style.maxWidth = '400px';
    toast.style.wordWrap = 'break-word';
    toast.style.borderLeft = `4px solid ${color.border}`;
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-20px)';
    toast.style.transition = 'all 0.3s ease-out';
    toast.style.pointerEvents = 'auto';
    toast.style.cursor = 'pointer';
    
    toast.textContent = message;
    
    // Add to container
    this.toastContainer.appendChild(toast);
    this.activeToasts.add(toast);

    // Animate in
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    // Emit event
    this.eventBus.emit('toast:show', { message, type });

    // Click to dismiss
    toast.addEventListener('click', () => {
      this.dismiss(toast);
    });

    // Auto dismiss
    const timeoutId = setTimeout(() => {
      this.dismiss(toast);
    }, duration);

    // Store timeout ID for cleanup
    (toast as any).__timeoutId = timeoutId;
  }

  /**
   * Dismiss a toast
   * @param toast - Toast element to dismiss
   */
  private dismiss(toast: HTMLElement): void {
    if (!this.activeToasts.has(toast)) {
      return;
    }

    // Clear timeout if exists
    if ((toast as any).__timeoutId) {
      clearTimeout((toast as any).__timeoutId);
    }

    // Animate out
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-20px)';

    // Remove after animation
    setTimeout(() => {
      toast.remove();
      this.activeToasts.delete(toast);
      this.eventBus.emit('toast:dismiss', { message: toast.textContent || '' });
    }, 300);
  }

  /**
   * Dismiss all toasts
   */
  dismissAll(): void {
    const toasts = Array.from(this.activeToasts);
    toasts.forEach(toast => this.dismiss(toast));
  }

  /**
   * Clean up and remove container
   */
  destroy(): void {
    this.dismissAll();
    if (this.toastContainer) {
      this.toastContainer.remove();
      this.toastContainer = null;
    }
    this.activeToasts.clear();
  }
}

