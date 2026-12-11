import { useRef } from 'react';
import { useMountEffect } from '../useMountEffect';
import { motion } from './motion';

interface Props {
  className?: string;
  /** Overall brightness, 0 to 1. */
  intensity?: number;
}

const SPACING = 15;
const LEVELS = 18;

/**
 * A lattice of small lights. Two slow lamps drift across it and the pointer carries a third,
 * which brightens and gently pushes the nearest points aside. It draws one still frame under
 * reduced motion, while the motion switch is off, and when it is off screen.
 */
export function Field({ className, intensity = 1 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useMountEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const blue = Array.from({ length: LEVELS }, (_, i) => `rgba(120, 165, 255, ${((i + 1) / LEVELS).toFixed(3)})`);
    const ice = Array.from({ length: LEVELS }, (_, i) => `rgba(205, 222, 255, ${((i + 1) / LEVELS).toFixed(3)})`);
    let width = 0;
    let height = 0;
    let frame = 0;
    let visible = true;
    let start = performance.now();
    let elapsed = 0;
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999, strength: 0, target: 0 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };

    const animated = () => !reduce.matches && !motion.isPaused() && visible && !document.hidden;

    function draw() {
      context!.clearRect(0, 0, width, height);
      const t = elapsed / 1000;
      const moving = animated();
      // Two lamps on slow orbits; still positions when nothing moves.
      const l1x = width * (0.78 + (moving ? 0.08 * Math.sin(t * 0.11) : 0));
      const l1y = height * (0.12 + (moving ? 0.08 * Math.cos(t * 0.09) : 0));
      const l2x = width * (0.14 + (moving ? 0.07 * Math.cos(t * 0.07) : 0));
      const l2y = height * (0.82 + (moving ? 0.06 * Math.sin(t * 0.1) : 0));
      const r1 = Math.max(width, height) * 0.42;
      const r2 = Math.max(width, height) * 0.38;
      const rp = 190;
      const buckets: number[][] = Array.from({ length: LEVELS * 2 }, () => []);
      const cols = Math.ceil(width / SPACING) + 1;
      const rows = Math.ceil(height / SPACING) + 1;
      const offsetX = (width - (cols - 1) * SPACING) / 2;
      const offsetY = (height - (rows - 1) * SPACING) / 2;
      const ps = pointer.strength;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          let x = offsetX + col * SPACING;
          let y = offsetY + row * SPACING;
          const d1 = ((x - l1x) ** 2 + (y - l1y) ** 2) / (r1 * r1);
          const d2 = ((x - l2x) ** 2 + (y - l2y) ** 2) / (r2 * r2);
          const ambient = 0.55 * Math.exp(-d1 * 2.2) + 0.42 * Math.exp(-d2 * 2.4);
          let lamp = 0;
          if (ps > 0.01) {
            const dx = x - pointer.x;
            const dy = y - pointer.y;
            const dist2 = dx * dx + dy * dy;
            lamp = ps * Math.exp(-dist2 / (rp * rp));
            // A soft lens: points near the pointer move outwards, at most a few pixels.
            const dist = Math.sqrt(dist2) || 1;
            const push = 7 * lamp;
            x += (dx / dist) * push;
            y += (dy / dist) * push;
          }
          const ripple = moving ? 0.05 * Math.sin(x * 0.012 + y * 0.008 - t * 0.6) : 0;
          const light = Math.min(1, (0.05 + ambient + ripple) * intensity + lamp * 0.85);
          if (light < 0.06) continue;
          const level = Math.min(LEVELS - 1, Math.floor(light * LEVELS));
          const warm = lamp > ambient ? LEVELS : 0;
          const size = 1 + light * 1.6;
          buckets[warm + level].push(x - size / 2, y - size / 2, size);
        }
      }
      buckets.forEach((items, index) => {
        if (!items.length) return;
        context!.fillStyle = index >= LEVELS ? ice[index - LEVELS] : blue[index];
        context!.beginPath();
        for (let i = 0; i < items.length; i += 3) context!.rect(items[i], items[i + 1], items[i + 2], items[i + 2]);
        context!.fill();
      });
    }

    const tick = (now: number) => {
      frame = 0;
      elapsed = now - start;
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      pointer.strength += (pointer.target - pointer.strength) * 0.08;
      draw();
      if (animated()) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (animated() && !frame) {
        start = performance.now() - elapsed;
        frame = requestAnimationFrame(tick);
      } else if (!animated()) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        pointer.strength = 0;
        pointer.target = 0;
        draw();
      }
    };
    const unsubscribe = motion.subscribe(wake);

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !animated()) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      if (pointer.strength < 0.02) { pointer.x = x; pointer.y = y; }
      pointer.tx = x;
      pointer.ty = y;
      pointer.target = inside ? 1 : 0;
      wake();
    };
    const leave = () => { pointer.target = 0; };

    const observer = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      wake();
    });
    observer.observe(canvas);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', wake);
    reduce.addEventListener('change', wake);
    resize();
    wake();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', wake);
      reduce.removeEventListener('change', wake);
      unsubscribe();
    };
  });

  return <canvas ref={canvasRef} className={className} aria-hidden="true" data-field="" />;
}
