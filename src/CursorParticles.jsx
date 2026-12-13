import { useEffect, useRef } from "react";

const MAX_PARTICLES = 3000;
// Burgundy shades only, as RGB values
const COLORS = ["121, 11, 19", "154, 58, 66", "84, 7, 12"];

export default function CursorParticles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reducedMotion || !finePointer) return undefined;

    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Fixed pool of particles, reused in a loop so memory never grows
    const particles = Array.from({ length: MAX_PARTICLES }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      color: COLORS[0],
      active: false,
    }));
    let nextIndex = 0;
    let lastX = null;
    let lastY = null;
    let frame = 0;

    const spawn = (x, y) => {
      const p = particles[nextIndex];
      nextIndex = (nextIndex + 1) % MAX_PARTICLES;

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 0.9 + 0.2;
      p.x = x + (Math.random() - 0.5) * 6;
      p.y = y + (Math.random() - 0.5) * 6;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = 45 + Math.random() * 45;
      p.life = p.maxLife;
      p.size = Math.random() * 2.2 + 0.7;
      p.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      p.active = true;
    };

    const onMove = (event) => {
      const x = event.clientX;
      const y = event.clientY;
      if (lastX === null) {
        lastX = x;
        lastY = y;
      }
      // Fill gaps between fast mouse moves so the trail stays continuous
      const distance = Math.hypot(x - lastX, y - lastY);
      const count = Math.min(6, Math.ceil(distance / 4) + 1);
      for (let i = 0; i < count; i += 1) {
        const t = count === 1 ? 1 : i / (count - 1);
        spawn(lastX + (x - lastX) * t, lastY + (y - lastY) * t);
      }
      lastX = x;
      lastY = y;
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!p.active) continue;

        p.life -= 1;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.97;
        p.vy *= 0.97;

        const fade = p.life / p.maxLife;
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = `rgb(${p.color})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * fade), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="cursor-particles" aria-hidden="true" />
  );
}