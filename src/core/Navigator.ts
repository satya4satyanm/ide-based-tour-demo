/**
 * Navigator handles framework-agnostic navigation and route readiness.
 * Uses history.pushState with location.href fallback.
 */
export class Navigator {
  /**
   * Navigate to a route and wait for readiness
   * @param route - Route/URL to navigate to
   * @param waitForSelector - Optional CSS selector to wait for after navigation
   * @param waitTimeout - Optional timeout in milliseconds (default: 5000)
   * @returns Promise that resolves when route is ready
   */
  async navigate(
    route: string,
    waitForSelector?: string,
    waitTimeout: number = 5000
  ): Promise<void> {
    // Navigate using history.pushState if same origin, otherwise use location.href
    try {
      const currentUrl = new URL(window.location.href);
      const targetUrl = new URL(route, window.location.href);

      if (currentUrl.origin === targetUrl.origin) {
        // Same origin: use pushState
        window.history.pushState({}, '', route);
      } else {
        // Different origin: use location.href
        window.location.href = route;
        // For cross-origin navigation, we can't wait for selector
        return;
      }
    } catch (error) {
      // If URL parsing fails, fall back to location.href
      window.location.href = route;
      return;
    }

    // Wait for selector if provided
    if (waitForSelector) {
      await this.waitForSelector(waitForSelector, waitTimeout);
    }
  }

  /**
   * Wait for a CSS selector to appear in the DOM (public for use by CaptionManager / per-step wait).
   * @param selector - CSS selector to wait for
   * @param timeout - Maximum time to wait in milliseconds
   * @returns Promise that resolves when selector is found or rejects on timeout
   */
  waitForSelector(selector: string, timeout: number = 5000): Promise<void> {
    return new Promise((resolve, reject) => {
      // Check immediately
      if (document.querySelector(selector)) {
        resolve();
        return;
      }

      // Set up polling
      const startTime = Date.now();
      const pollInterval = 50; // Check every 50ms
      const maxAttempts = Math.ceil(timeout / pollInterval);

      let attempts = 0;
      const intervalId = setInterval(() => {
        attempts++;

        if (document.querySelector(selector)) {
          clearInterval(intervalId);
          resolve();
          return;
        }

        if (attempts >= maxAttempts || Date.now() - startTime >= timeout) {
          clearInterval(intervalId);
          reject(
            new Error(
              `Timeout waiting for selector "${selector}" after ${timeout}ms`
            )
          );
        }
      }, pollInterval);
    });
  }

  /**
   * Get the current route/URL
   * @returns Current route string
   */
  getCurrentRoute(): string {
    return window.location.pathname + window.location.search + window.location.hash;
  }
}

