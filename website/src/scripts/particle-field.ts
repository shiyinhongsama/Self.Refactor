import {
  createParticles,
  MASK_HEIGHT,
  MASK_WIDTH,
  particleLayout,
  type Particle
} from '../lib/particle-model';

interface PointerState {
  x: number;
  y: number;
  sx: number;
  sy: number;
  active: boolean;
}

function drawKnowledgeMask(mask: CanvasRenderingContext2D): void {
  mask.fillStyle = '#fff';
  mask.strokeStyle = '#fff';
  mask.lineCap = 'round';
  mask.lineJoin = 'round';

  mask.beginPath();
  mask.moveTo(260, 448);
  mask.bezierCurveTo(207, 419, 126, 414, 64, 446);
  mask.lineTo(55, 548);
  mask.bezierCurveTo(132, 520, 205, 527, 260, 558);
  mask.bezierCurveTo(315, 527, 388, 520, 465, 548);
  mask.lineTo(456, 446);
  mask.bezierCurveTo(394, 414, 313, 419, 260, 448);
  mask.closePath();
  mask.fill();

  mask.globalCompositeOperation = 'destination-out';
  mask.beginPath();
  mask.moveTo(260, 452);
  mask.lineTo(260, 551);
  mask.lineWidth = 5;
  mask.stroke();
  mask.globalCompositeOperation = 'source-over';

  const branch = (x: number, y: number, length: number, angle: number, lineWidth: number, depth: number): void => {
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;
    mask.lineWidth = lineWidth;
    mask.beginPath();
    mask.moveTo(x, y);
    mask.lineTo(x2, y2);
    mask.stroke();
    if (depth <= 0) {
      mask.beginPath();
      mask.arc(x2, y2, 4 + (5 - depth) * .6, 0, Math.PI * 2);
      mask.fill();
      return;
    }
    const sway = Math.sin(depth * 2.1 + x * .01) * .12;
    branch(x2, y2, length * .7, angle - .48 + sway, lineWidth * .68, depth - 1);
    branch(x2, y2, length * .66, angle + .5 + sway, lineWidth * .66, depth - 1);
    if (depth === 2) branch(x2, y2, length * .52, angle + .04, lineWidth * .5, depth - 1);
  };
  branch(260, 452, 92, -Math.PI / 2, 17, 5);

  for (const [x, y, radius] of [
    [118, 220, 5], [402, 188, 4], [150, 110, 3],
    [376, 92, 5], [92, 330, 3], [428, 314, 4]
  ]) {
    mask.beginPath();
    mask.arc(x, y, radius, 0, Math.PI * 2);
    mask.fill();
  }
}

export function initParticleField(field: HTMLElement): () => void {
  const canvas = field.querySelector<HTMLCanvasElement>('[data-particle-canvas]');
  const cursor = field.querySelector<HTMLElement>('[data-particle-cursor]');
  const coordinates = field.querySelector<HTMLElement>('[data-particle-coordinates]');
  const countLabel = field.querySelector<HTMLElement>('[data-particle-count]');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) {
    field.dataset.particleState = 'unavailable';
    return () => undefined;
  }

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const pointer: PointerState = { x: 0, y: 0, sx: 0, sy: 0, active: false };
  let width = 1;
  let height = 1;
  let particles: Particle[] = [];
  let frame = 0;
  let pulseAt = -10000;
  let stopped = false;

  const buildParticles = (): boolean => {
    const maskCanvas = canvas.ownerDocument.createElement('canvas');
    maskCanvas.width = MASK_WIDTH;
    maskCanvas.height = MASK_HEIGHT;
    const mask = maskCanvas.getContext('2d');
    if (!mask) {
      field.dataset.particleState = 'unavailable';
      particles = [];
      return false;
    }
    drawKnowledgeMask(mask);
    particles = createParticles(mask.getImageData(0, 0, MASK_WIDTH, MASK_HEIGHT).data, width);
    if (countLabel) countLabel.textContent = `${particles.length.toLocaleString('en-US')} PARTICLES`;
    return true;
  };

  const drawFrame = (now: number): void => {
    ctx.clearRect(0, 0, width, height);
    pointer.sx += (pointer.x - pointer.sx) * .08;
    pointer.sy += (pointer.y - pointer.sy) * .08;
    const rotY = (pointer.sx / Math.max(1, width) - .5) * .5 + Math.sin(now * .00012) * .035;
    const rotX = (pointer.sy / Math.max(1, height) - .5) * .28;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const layout = particleLayout(width, height);
    const pulseAge = (now - pulseAt) / 950;

    for (const particle of particles) {
      const x1 = particle.x * cosY + particle.z * sinY;
      const z1 = -particle.x * sinY + particle.z * cosY;
      const y1 = particle.y * cosX - z1 * sinX;
      const z2 = particle.y * sinX + z1 * cosX;
      const perspective = 620 / (620 + z2);
      let screenX = layout.centerX + x1 * perspective * layout.scale;
      let screenY = layout.centerY + y1 * perspective * layout.scale;

      if (pointer.active && !particle.star) {
        const dx = screenX - pointer.sx;
        const dy = screenY - pointer.sy;
        const distance = Math.hypot(dx, dy);
        if (distance < 115 && distance > .1) {
          const force = (1 - distance / 115) * 24;
          screenX += dx / distance * force;
          screenY += dy / distance * force;
        }
      }
      if (pulseAge >= 0 && pulseAge < 1 && !particle.star) {
        const ring = pulseAge * 340;
        const distance = Math.hypot(screenX - pointer.sx, screenY - pointer.sy);
        const band = Math.max(0, 1 - Math.abs(distance - ring) / 55);
        const force = band * (1 - pulseAge) * 32;
        if (distance > .1) {
          screenX += (screenX - pointer.sx) / distance * force;
          screenY += (screenY - pointer.sy) / distance * force;
        }
      }

      const twinkle = .76 + Math.sin(now * .0014 + particle.phase) * .24;
      const alpha = Math.max(.03, particle.alpha * twinkle * (particle.star ? .7 : 1));
      ctx.fillStyle = particle.pale
        ? `rgba(239,255,220,${alpha})`
        : `rgba(190,235,151,${alpha})`;
      ctx.beginPath();
      ctx.arc(screenX, screenY, Math.max(.25, particle.size * perspective), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const render = (now: number): void => {
    if (stopped) return;
    drawFrame(now);
    if (!stopped) frame = requestAnimationFrame(render);
  };

  const onPointerMove = (event: PointerEvent): void => {
    const rect = field.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
    pointer.active = true;
    if (cursor) {
      cursor.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
      cursor.classList.add('visible');
    }
    if (coordinates) {
      coordinates.textContent = `X ${String(Math.round(pointer.x)).padStart(3, '0')} · Y ${String(Math.round(pointer.y)).padStart(3, '0')}`;
    }
  };
  const onPointerLeave = (): void => {
    pointer.active = false;
    cursor?.classList.remove('visible');
  };
  const onPointerDown = (event: PointerEvent): void => {
    onPointerMove(event);
    pulseAt = performance.now();
  };

  const resize = (): void => {
    if (stopped) return;
    const rect = field.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!pointer.active) {
      pointer.x = pointer.sx = width / 2;
      pointer.y = pointer.sy = height / 2;
    }
    if (buildParticles() && reducedMotion) drawFrame(0);
  };

  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    if (frame) cancelAnimationFrame(frame);
    field.removeEventListener('pointermove', onPointerMove);
    field.removeEventListener('pointerleave', onPointerLeave);
    field.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pagehide', stop);
    field.dataset.particleState = 'stopped';
  };

  resize();
  if (field.dataset.particleState === 'unavailable') return stop;
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', stop, { once: true });

  if (reducedMotion) {
    field.dataset.particleState = 'static';
  } else {
    field.dataset.particleState = 'active';
    field.addEventListener('pointermove', onPointerMove);
    field.addEventListener('pointerleave', onPointerLeave);
    field.addEventListener('pointerdown', onPointerDown);
    frame = requestAnimationFrame(render);
  }
  return stop;
}
