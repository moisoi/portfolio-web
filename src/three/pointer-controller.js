export class PointerController {
  constructor(element) {
    this.element = element;
    this.x = 0; this.y = 0;
    this.fine = matchMedia('(hover: hover) and (pointer: fine)');
    this.move = event => {
      if (!this.fine.matches || event.pointerType !== 'mouse') return;
      const rect = element.getBoundingClientRect();
      this.x = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
      this.y = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    };
    this.leave = () => { this.x = 0; this.y = 0; };
    element.addEventListener('pointermove', this.move, { passive: true });
    element.addEventListener('pointerleave', this.leave);
    element.addEventListener('pointercancel', this.leave);
  }
  dispose() {
    this.element.removeEventListener('pointermove', this.move);
    this.element.removeEventListener('pointerleave', this.leave);
    this.element.removeEventListener('pointercancel', this.leave);
  }
}
