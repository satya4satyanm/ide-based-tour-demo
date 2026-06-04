import type { TourEventMap, EventHandler, Subscription } from './types.js';

/**
 * Typed event bus for tour lifecycle events.
 * Provides type-safe event subscription and emission.
 */
export class EventBus {
  private listeners: Map<keyof TourEventMap, Set<EventHandler<any>>> = new Map();

  /**
   * Subscribe to a specific event type
   * @param event - Event type to listen for
   * @param handler - Handler function to call when event is emitted
   * @returns Subscription handle with unsubscribe method
   */
  on<T extends keyof TourEventMap>(
    event: T,
    handler: EventHandler<T>
  ): Subscription {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    const handlers = this.listeners.get(event)!;
    handlers.add(handler);

    return {
      unsubscribe: () => {
        handlers.delete(handler);
        if (handlers.size === 0) {
          this.listeners.delete(event);
        }
      },
    };
  }

  /**
   * Subscribe to an event once (auto-unsubscribes after first emission)
   * @param event - Event type to listen for
   * @param handler - Handler function to call when event is emitted
   * @returns Subscription handle with unsubscribe method
   */
  once<T extends keyof TourEventMap>(
    event: T,
    handler: EventHandler<T>
  ): Subscription {
    const wrappedHandler = ((payload: TourEventMap[T]) => {
      handler(payload);
      subscription.unsubscribe();
    }) as EventHandler<T>;

    const subscription = this.on(event, wrappedHandler);
    return subscription;
  }

  /**
   * Unsubscribe from an event
   * @param event - Event type to unsubscribe from
   * @param handler - Handler function to remove
   */
  off<T extends keyof TourEventMap>(
    event: T,
    handler: EventHandler<T>
  ): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Emit an event to all subscribers
   * @param event - Event type to emit
   * @param payload - Event payload data
   */
  emit<T extends keyof TourEventMap>(
    event: T,
    payload: TourEventMap[T]
  ): void {
    const handlers = this.listeners.get(event);
    if (handlers) {
      handlers.forEach((handler) => {
        try {
          handler(payload);
        } catch (error) {
          // Emit error event if handler throws
          this.emit('error', {
            error: error instanceof Error ? error : new Error(String(error)),
            context: { event, payload },
          });
        }
      });
    }
  }

  /**
   * Remove all listeners for a specific event type
   * @param event - Event type to clear (optional, clears all if not provided)
   */
  clear(event?: keyof TourEventMap): void {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }

  /**
   * Get the number of listeners for a specific event type
   * @param event - Event type to check
   * @returns Number of listeners
   */
  listenerCount(event: keyof TourEventMap): number {
    return this.listeners.get(event)?.size ?? 0;
  }
}

