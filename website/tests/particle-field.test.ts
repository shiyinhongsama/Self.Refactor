// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initParticleField } from '../src/scripts/particle-field';

const makeContext = () => ({
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  beginPath: vi.fn(),
  arc: vi.fn(),
  fill: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  bezierCurveTo: vi.fn(),
  closePath: vi.fn(),
  stroke: vi.fn(),
  getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(520 * 620 * 4) }))
});

let field: HTMLElement;
let context: ReturnType<typeof makeContext>;
let maskContext: ReturnType<typeof makeContext>;
let reduced = false;
let requestFrame: ReturnType<typeof vi.fn>;
let cancelFrame: ReturnType<typeof vi.fn>;

beforeEach(() => {
  document.body.innerHTML = `
    <div data-particle-field>
      <canvas data-particle-canvas></canvas>
      <span data-particle-count></span>
      <span data-particle-coordinates></span>
      <i data-particle-cursor></i>
    </div>`;
  field = document.querySelector<HTMLElement>('[data-particle-field]')!;
  vi.spyOn(field, 'getBoundingClientRect').mockReturnValue({ width: 1200, height: 610, left: 0, top: 0 } as DOMRect);
  context = makeContext();
  maskContext = makeContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
    return (this.hasAttribute('data-particle-canvas') ? context : maskContext) as unknown as CanvasRenderingContext2D;
  });
  requestFrame = vi.fn(() => 37);
  cancelFrame = vi.fn();
  vi.stubGlobal('requestAnimationFrame', requestFrame);
  vi.stubGlobal('cancelAnimationFrame', cancelFrame);
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn(() => ({ matches: reduced }))
  });
});

afterEach(() => {
  reduced = false;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('particle field lifecycle', () => {
  it('draws one static frame without scheduling animation for reduced motion', () => {
    reduced = true;
    const stop = initParticleField(field);
    expect(requestFrame).not.toHaveBeenCalled();
    expect(context.clearRect).toHaveBeenCalledTimes(1);
    expect(field.dataset.particleState).toBe('static');
    stop();
  });

  it('schedules one frame and makes repeated cleanup idempotent', () => {
    const stop = initParticleField(field);
    expect(requestFrame).toHaveBeenCalledTimes(1);
    stop();
    stop();
    expect(cancelFrame).toHaveBeenCalledTimes(1);
    expect(cancelFrame).toHaveBeenCalledWith(37);
    expect(field.dataset.particleState).toBe('stopped');
  });

  it('stops responding to pointer movement after cleanup', () => {
    const stop = initParticleField(field);
    const coordinates = field.querySelector('[data-particle-coordinates]')!;
    field.dispatchEvent(new MouseEvent('pointermove', { clientX: 120, clientY: 80 }));
    expect(coordinates.textContent).toBe('X 120 · Y 080');
    stop();
    field.dispatchEvent(new MouseEvent('pointermove', { clientX: 300, clientY: 200 }));
    expect(coordinates.textContent).toBe('X 120 · Y 080');
  });

  it('keeps a usable no-op cleanup when Canvas is unavailable', () => {
    vi.restoreAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const stop = initParticleField(field);
    expect(field.dataset.particleState).toBe('unavailable');
    expect(() => stop()).not.toThrow();
    expect(requestFrame).not.toHaveBeenCalled();
  });
});
