import { useEffect, useRef } from 'react';

interface FireworksOverlayProps {
  active: boolean;
  triggerKey?: number;
  durationMs?: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  decay: number;
  size: number;
  gravity: number;
  twinkle: boolean;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  trail: Array<{ x: number; y: number }>;
}

const PALETTE = [
  '#FFC93C',
  '#FF6B9D',
  '#2EC4B6',
  '#38BDF8',
  '#A855F7',
  '#34D399',
  '#FB7185',
  '#FBBF24',
];

export function FireworksOverlay({
  active,
  triggerKey = 0,
  durationMs = 4200,
}: FireworksOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];

    const spawnBurst = (cx: number, cy: number, baseColor: string, count = 48) => {
      const altColor = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.8 + Math.random() * 5.2;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? altColor : baseColor,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.014,
          size: 2 + Math.random() * 2.5,
          gravity: 0.065,
          twinkle: Math.random() < 0.35,
        });
      }
    };

    const launchRocket = () => {
      const x = width * (0.15 + Math.random() * 0.7);
      const targetY = height * (0.16 + Math.random() * 0.34);
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      rockets.push({
        x,
        y: height + 10,
        vx: (Math.random() - 0.5) * 2.2,
        vy: -(8.5 + Math.random() * 3.5),
        targetY,
        color,
        trail: [],
      });
    };

    // Initial celebratory bursts immediately so user sees instant impact
    spawnBurst(width * 0.28, height * 0.32, '#FFC93C', 52);
    spawnBurst(width * 0.72, height * 0.28, '#FF6B9D', 52);

    const startedAt = performance.now();
    let lastLaunchAt = startedAt - 250;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startedAt;
      ctx.clearRect(0, 0, width, height);

      if (elapsed < durationMs - 900 && now - lastLaunchAt > 360) {
        launchRocket();
        if (Math.random() < 0.45) {
          launchRocket();
        }
        lastLaunchAt = now;
      }

      for (let i = rockets.length - 1; i >= 0; i -= 1) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 6) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.12;

        ctx.beginPath();
        for (let t = 0; t < r.trail.length; t += 1) {
          const pt = r.trail[t];
          if (t === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(r.x, r.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.2) {
          spawnBurst(r.x, r.y, r.color, 54);
          rockets.splice(i, 1);
        }
      }

      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.985;
        s.vy = s.vy * 0.985 + s.gravity;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle && Math.random() < 0.25 ? 0.35 : 1;
        ctx.globalAlpha = Math.max(0, s.alpha * flicker);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (elapsed < durationMs || rockets.length > 0 || sparks.length > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, triggerKey, durationMs]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50"
    />
  );
}
