import "@testing-library/jest-dom";
import { expect, vi } from "vitest";
import { toHaveNoViolations } from "jest-axe";

expect.extend(toHaveNoViolations);

// matchMedia
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// IntersectionObserver
class IO {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() { return []; }
}
// @ts-expect-error - jsdom shim
window.IntersectionObserver = IO;
// @ts-expect-error - jsdom shim
global.IntersectionObserver = IO;

// ResizeObserver (used by Radix / Recharts)
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
// @ts-expect-error - jsdom shim
window.ResizeObserver = RO;
// @ts-expect-error - jsdom shim
global.ResizeObserver = RO;

// scrollTo
window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

// PointerEvent shims used by Radix
if (!("PointerEvent" in window)) {
  // @ts-expect-error - jsdom shim
  window.PointerEvent = class extends Event {};
}
// @ts-expect-error - jsdom shim
HTMLElement.prototype.hasPointerCapture = HTMLElement.prototype.hasPointerCapture || (() => false);
// @ts-expect-error - jsdom shim
HTMLElement.prototype.releasePointerCapture = HTMLElement.prototype.releasePointerCapture || (() => {});
// @ts-expect-error - jsdom shim
HTMLElement.prototype.scrollIntoView = HTMLElement.prototype.scrollIntoView || (() => {});
