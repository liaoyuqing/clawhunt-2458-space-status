import '@testing-library/jest-dom/vitest';

// jsdom 没有实现这些浏览器 API，TDesign 的部分组件（定位、尺寸测量）会用到。
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = RO;
(globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = RO;
if (!window.matchMedia) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false
    })
  });
}
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {};
}
