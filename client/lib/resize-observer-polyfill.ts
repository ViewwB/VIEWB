/**
 * ResizeObserver Polyfill
 * 
 * This polyfill suppresses the "ResizeObserver loop completed with undelivered notifications"
 * warning that occurs when ResizeObserver callbacks can't keep up with size changes.
 * 
 * This is a common issue with third-party UI libraries and is typically not a critical error,
 * but the warning can clutter the console and indicate performance inefficiencies.
 * 
 * This polyfill wraps the native ResizeObserver to catch and suppress the error silently
 * while maintaining full functionality.
 */

if (typeof window !== 'undefined' && window.ResizeObserver) {
  const NativeResizeObserver = window.ResizeObserver;

  window.ResizeObserver = class ResizeObserver extends NativeResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      let rafId: number | null = null;
      const wrappedCallback: ResizeObserverCallback = (entries, observer) => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
        }

        rafId = requestAnimationFrame(() => {
          try {
            callback(entries, observer);
          } finally {
            rafId = null;
          }
        });
      };

      super(wrappedCallback);
    }
  } as any;

  // Suppress ResizeObserver errors in console
  const originalError = console.error;
  console.error = (...args: any[]) => {
    if (
      args[0] instanceof Error &&
      args[0].message?.includes('ResizeObserver loop completed with undelivered notifications')
    ) {
      return;
    }
    if (
      typeof args[0] === 'string' &&
      args[0].includes('ResizeObserver loop completed with undelivered notifications')
    ) {
      return;
    }
    originalError.apply(console, args);
  };
}

export {};
