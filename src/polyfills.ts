/**
 * Conditionally load web platform polyfills only when native support is missing.
 * Guards against SSR where `window` / DOM prototypes are absent.
 */
export function loadConditionalPolyfills(): void {
  if (typeof window === 'undefined') return;

  // Invoker Commands API (command / commandfor)
  if (
    typeof HTMLButtonElement !== 'undefined' &&
    !('commandForElement' in HTMLButtonElement.prototype)
  ) {
    void import('invokers-polyfill');
  }

  // Popover API (used by non-modal <dialog popover>)
  if (
    typeof HTMLElement !== 'undefined' &&
    !Object.hasOwn(HTMLElement.prototype, 'popover')
  ) {
    void import('@oddbird/popover-polyfill');
  }
}
