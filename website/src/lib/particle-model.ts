export const MASK_WIDTH = 520;
export const MASK_HEIGHT = 620;

export interface Particle {
  x: number;
  y: number;
  z: number;
  size: number;
  alpha: number;
  phase: number;
  pale: boolean;
  star: boolean;
}

export function createParticles(
  alpha: ArrayLike<number>,
  viewportWidth: number,
  random: () => number = Math.random
): Particle[] {
  const particles: Particle[] = [];
  const step = viewportWidth < 520 ? 5 : 4;
  for (let y = 0; y < MASK_HEIGHT; y += step) {
    for (let x = 0; x < MASK_WIDTH; x += step) {
      if (alpha[(y * MASK_WIDTH + x) * 4 + 3] <= 90) continue;
      particles.push({
        x: x - 260,
        y: (y - 310) * .78,
        z: (random() - .5) * 46,
        size: .45 + random() * 1.25,
        alpha: .32 + random() * .62,
        phase: random() * Math.PI * 2,
        pale: random() > .82,
        star: false
      });
    }
  }
  for (let i = 0; i < 130; i++) particles.push({
    x: (random() - .5) * 620,
    y: (random() - .5) * 680,
    z: (random() - .5) * 180,
    size: .3 + random() * .8,
    alpha: .06 + random() * .18,
    phase: random() * Math.PI * 2,
    pale: false,
    star: true
  });
  return particles;
}

export function particleLayout(width: number, height: number) {
  const compact = width < 860;
  return {
    compact,
    scale: compact
      ? Math.min(width / 460, height / 720) * 1.05
      : Math.min(width / 900, height / 560) * 1.25,
    centerX: width * (compact ? .5 : .67),
    centerY: height * (compact ? .69 : .51)
  };
}
