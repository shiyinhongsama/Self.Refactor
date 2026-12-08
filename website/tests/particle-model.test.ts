import { describe, expect, it } from 'vitest';
import { createParticles, MASK_HEIGHT, MASK_WIDTH, particleLayout } from '../src/lib/particle-model';

const mask = (points: Array<[number, number]>) => {
  const alpha = new Uint8ClampedArray(MASK_WIDTH * MASK_HEIGHT * 4);
  for (const [x, y] of points) alpha[(y * MASK_WIDTH + x) * 4 + 3] = 255;
  return alpha;
};

describe('particle model', () => {
  it('samples only opaque mask points and adds deterministic stars', () => {
    const particles = createParticles(mask([[4, 4], [5, 5]]), 800, () => 0.5);
    expect(particles.filter(particle => !particle.star)).toHaveLength(1);
    expect(particles.filter(particle => particle.star)).toHaveLength(130);
    expect(particles[0]).toMatchObject({ x: -256, z: 0, pale: false });
  });

  it('uses sparse sampling and a compact layout on narrow screens', () => {
    const particles = createParticles(mask([[4, 4], [5, 5]]), 390, () => 0.5);
    expect(particles.filter(particle => !particle.star)).toHaveLength(1);
    expect(particles[0].x).toBe(-255);
    expect(particleLayout(390, 450)).toEqual({
      compact: true,
      scale: Math.min(390 / 460, 450 / 720) * 1.05,
      centerX: 195,
      centerY: 310.5
    });
  });
});
