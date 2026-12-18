import { useEffect, useRef } from "react";

const COLORS = ["121, 11, 19", "154, 58, 66", "84, 7, 12"];

export default function CursorParticles() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reducedMotion) return undefined;

    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const MAX_PARTICLES = isTouch ? 1500 : 3000;
    const PER_MOVE = isTouch ? 3 : 6;
    // Dots added per scroll event while a finger is on the screen
    const PER_SCROLL = 2;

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

    // True only while a finger is touching the screen
    let fingerDown = false;
    let touchX = 0;
    let touchY = 0;

    const spawn = (x, y) => {
      const p = particles[nextIndex];
      nextIndex = (nextIndex + 1) % MAX_PARTICLES;

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 0.9 + 0.2;
      p.x = x + (Math.random() - 0.5) * 8;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = 40 + Math.random() * 30;
      p.life = p.maxLife;
      p.size = Math.random() * 2.2 + 0.7;
      p.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      p.active = true;
    };

    // Mouse and pen: fill the gap between two positions so the trail is continuous
    const trailTo = (x, y) => {
      if (lastX === null) {
        lastX = x;
        lastY = y;
      }
      const distance = Math.hypot(x - lastX, y - lastY);
      const count = Math.min(PER_MOVE, Math.ceil(distance / 4) + 1);
      for (let i = 0; i < count; i += 1) {
        const t = count === 1 ? 1 : i / (count - 1);
        spawn(lastX + (x - lastX) * t, lastY + (y - lastY) * t);
      }
      lastX = x;
      lastY = y;
    };

    const onPointerMove = (event) => {
      // Touch is handled by the touch listeners below
      if (event.pointerType === "touch") return;
      trailTo(event.clientX, event.clientY);
    };

    const onTouchStart = (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      fingerDown = true;
      touchX = touch.clientX;
      touchY = touch.clientY;
      lastX = null;
      lastY = null;
    };

    const onTouchMove = (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      touchX = touch.clientX;
      touchY = touch.clientY;
      trailTo(touch.clientX, touch.clientY);
    };

    const onTouchEnd = (event) => {
      // Stop as soon as no finger remains on the screen
      if (event.touches.length === 0) {
        fingerDown = false;
        lastX = null;
        lastY = null;
      }
    };

    // Scrolling moves the page under a finger that is still down,
    // so add a few dots at the finger's position while it lasts
    const onScroll = () => {
      if (!fingerDown) return;
      for (let i = 0; i < PER_SCROLL; i += 1) {
        spawn(touchX, touchY);
      }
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
        p.vx *= 0.96;
        p.vy *= 0.96;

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

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas ref={canvasRef} className="cursor-particles" aria-hidden="true" />
  );
}