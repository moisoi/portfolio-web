export class PerformanceManager {
  constructor(element, onResize) {
    this.element = element;
    this.onResize = onResize;
    this.mobile = matchMedia('(max-width: 640px)');
    this.resize = () => onResize();
    this.observer = 'ResizeObserver' in window ? new ResizeObserver(this.resize) : null;
    this.observer?.observe(element);
    window.addEventListener('resize', this.resize, { passive: true });
  }
  pixelRatio() { return Math.min(window.devicePixelRatio || 1, this.mobile.matches ? 1.15 : 1.5); }
  dispose() {
    this.observer?.disconnect();
    window.removeEventListener('resize', this.resize);
  }
}
