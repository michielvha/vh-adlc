import { useRef } from 'react';
import { useMountEffect } from '../useMountEffect';
import { motion } from './motion';

export type FieldVariant = 'curtains' | 'beam' | 'halo' | 'trail';

interface Props {
  variant: FieldVariant;
  className?: string;
}

const PITCH = 5;
/** Light every LED shows at rest; only the full-width hero wall glows everywhere. */
const FLOOR: Record<FieldVariant, number> = { curtains: 0.05, beam: 0, halo: 0, trail: 0 };
const FRAME_MS = 1000 / 30;

/** Light in 0..1 and a hue mix (0 blue, 1 violet) for one LED, in normalised coordinates. */
type Shader = (x: number, y: number, t: number, aspect: number) => [number, number];

const smooth = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

const shaders: Record<FieldVariant, Shader> = {
  // Folded curtains of light at both sides, dark behind the copy.
  curtains: (x, y, t) => {
    const left = 1 - smooth(0.04, 0.3, x);
    const right = smooth(0.68, 0.97, x);
    const sway = Math.sin(y * 3.1 + t * 0.35) * 0.018;
    const foldsL = 0.5 + 0.5 * Math.sin((x + sway) * 58 + Math.sin(y * 2.2 + t * 0.25) * 1.6);
    const foldsR = 0.5 + 0.5 * Math.sin((x - sway) * 64 + 1.7 + Math.sin(y * 1.8 - t * 0.3) * 1.9);
    const fallL = 0.35 + 0.65 * smooth(0.05, 0.75, y);
    const fallR = 0.45 + 0.55 * (1 - smooth(0.2, 1.05, y));
    const l = left * (0.25 + 0.75 * foldsL ** 2.2) * fallL * 0.8;
    const r = right * (0.25 + 0.75 * foldsR ** 2.2) * fallR;
    const light = Math.min(1, l + r);
    return [light, r > l ? 0.35 + 0.4 * (1 - y) : 0.08];
  },
  // One diagonal streak, as at the top right of a section.
  beam: (x, y, t) => {
    const d = (x - 0.62) * 0.9 + (y - 0.5) * 0.55;
    const along = smooth(0, 0.35, x) * (1 - smooth(0.75, 1, y)) * smooth(0, 0.08, 1 - x) * smooth(0, 0.1, y);
    const width = 0.035 + 0.02 * Math.sin(t * 0.4 + y * 4);
    const core = Math.exp(-(d * d) / (width * width));
    const flicker = 0.75 + 0.25 * Math.sin(y * 40 - t * 1.2);
    return [Math.min(1, core * along * flicker * 1.1), 0.2 + 0.5 * y];
  },
  // A soft halo around a card or the closing call to action.
  halo: (x, y, t) => {
    const dx = (x - 0.5) * 2;
    const dy = (y - 0.42) * 2;
    const r2 = dx * dx + dy * dy;
    const glow = Math.exp(-r2 / 0.55);
    const edge = smooth(0, 0.18, x) * smooth(0, 0.18, 1 - x) * smooth(0, 0.18, y) * smooth(0, 0.18, 1 - y);
    const shimmer = 0.75 + 0.25 * Math.sin(Math.atan2(dy, dx) * 3 + t * 0.4);
    return [Math.min(1, glow * edge * shimmer * 0.85), 0.25 + 0.5 * (1 - y)];
  },
  // A sweeping arc of light below the footer logo.
  trail: (x, y, t, aspect) => {
    const dx = (x - 0.5) * aspect;
    const dy = (y - 1.25) * 1.6;
    const r = Math.sqrt(dx * dx + dy * dy);
    const band = Math.exp(-((r - 1.05) ** 2) / 0.006);
    const angle = Math.atan2(dy, dx);
    const sweep = 0.35 + 0.65 * Math.exp(-((Math.sin((angle + Math.PI / 2) * 1.2 - t * 0.35)) ** 2) / 0.08);
    return [Math.min(1, band * sweep), 0.25 + 0.5 * x];
  },
};

/**
 * A wall of small round lights, drawn at one pixel per light and scaled up through a dot mask.
 * The pointer adds a little light where it rests. One still frame is drawn under reduced
 * motion, while the motion switch is off, and when the field is off screen.
 */
export function Field({ variant, className }: Props) {
  const ledsRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useMountEffect(() => {
    const box = boxRef.current;
    const leds = ledsRef.current;
    const glow = glowRef.current;
    const context = leds?.getContext('2d');
    const glowContext = glow?.getContext('2d');
    if (!box || !leds || !glow || !context || !glowContext) return;
    const shade = shaders[variant];
    const floor = FLOOR[variant];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cols = 0;
    let rows = 0;
    let image: ImageData | null = null;
    let frame = 0;
    let last = 0;
    let visible = true;
    let started = performance.now();
    let elapsed = 6000;
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, s: 0, ts: 0 };

    const animated = () => !reduce.matches && !motion.isPaused() && visible && !document.hidden;

    const resize = () => {
      const rect = box.getBoundingClientRect();
      cols = Math.max(1, Math.ceil(rect.width / PITCH));
      rows = Math.max(1, Math.ceil(rect.height / PITCH));
      for (const canvas of [leds, glow]) {
        canvas.width = cols;
        canvas.height = rows;
        canvas.style.width = `${cols * PITCH}px`;
        canvas.style.height = `${rows * PITCH}px`;
      }
      image = context.createImageData(cols, rows);
      draw();
    };

    function draw() {
      if (!image) return;
      const data = image.data;
      const t = elapsed / 1000;
      const aspect = cols / rows;
      for (let row = 0; row < rows; row++) {
        const y = row / rows;
        for (let col = 0; col < cols; col++) {
          const x = col / cols;
          let [light, violet] = shade(x, y, t, aspect);
          if (pointer.s > 0.01) {
            const dx = (x - pointer.x) * aspect;
            const dy = y - pointer.y;
            light = Math.min(1, light + pointer.s * 0.22 * Math.exp(-(dx * dx + dy * dy) / 0.012) * (0.3 + light));
          }
          const i = (row * cols + col) * 4;
          // Blue (#6b9dff) to violet (#8b6cf0), brighter towards white at the core.
          const core = light * light;
          data[i] = 107 + (139 - 107) * violet + (238 - 107) * core * 0.45;
          data[i + 1] = 157 + (108 - 157) * violet + (240 - 157) * core * 0.45;
          data[i + 2] = 255 + (240 - 255) * violet;
          data[i + 3] = Math.round(Math.min(1, floor + light) * 255);
        }
      }
      context!.putImageData(image, 0, 0);
      glowContext!.clearRect(0, 0, cols, rows);
      glowContext!.drawImage(leds!, 0, 0);
      box!.dataset.painted = '';
    }

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS) return;
      last = now;
      elapsed = now - started;
      pointer.x += (pointer.tx - pointer.x) * 0.14;
      pointer.y += (pointer.ty - pointer.y) * 0.14;
      pointer.s += (pointer.ts - pointer.s) * 0.1;
      draw();
      if (!animated()) { cancelAnimationFrame(frame); frame = 0; }
    };

    const wake = () => {
      if (animated()) {
        if (!frame) { started = performance.now() - elapsed; frame = requestAnimationFrame(tick); }
      } else {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        pointer.s = 0;
        pointer.ts = 0;
        draw();
      }
    };

    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || !animated()) return;
      const rect = box.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      if (pointer.s < 0.02) { pointer.x = x; pointer.y = y; }
      pointer.tx = x;
      pointer.ty = y;
      pointer.ts = inside ? 1 : 0;
    };

    const observer = new IntersectionObserver(entries => { visible = entries.some(entry => entry.isIntersecting); wake(); });
    observer.observe(box);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(box);
    const unsubscribe = motion.subscribe(wake);
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', wake);
    reduce.addEventListener('change', wake);
    resize();
    wake();
    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      unsubscribe();
      window.removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', wake);
      reduce.removeEventListener('change', wake);
    };
  });

  return (
    <div ref={boxRef} className={`field field-${variant}${className ? ` ${className}` : ''}`} aria-hidden="true" data-field="">
      <canvas ref={glowRef} className="field-glow" />
      <canvas ref={ledsRef} className="field-leds" />
    </div>
  );
}
