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
    // Mouse: dots per pointer move. Touch uses the smoothed path instead.
    const PER_MOVE = 6;
    // Touch: how closely the trail follows the finger (0 to 1, higher = tighter)
    const FOLLOW = 0.3;
    // Touch: dots emitted per frame while the finger is down and the page scrolls
    const SCROLL_RATE = 2;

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
    let frame = 0;

    const spawn = (x, y, spread = 6) => {
      const p = particles[nextIndex];
      nextIndex = (nextIndex + 1) % MAX_PARTICLES;

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 0.5 + 0.1;
      p.x = x + (Math.random() - 0.5) * spread;
      p.y = y + (Math.random() - 0.5) * spread;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.maxLife = 40 + Math.random() * 25;
      p.life = p.maxLife;
      p.size = Math.random() * 2 + 0.7;
      p.color = COLORS[Math.floor(Math.random() * COLORS.length)];
      p.active = true;
    };

    // Mouse and pen: fill the gap between two positions
    let lastX = null;
    let lastY = null;
    const trailTo = (x, y, perMove) => {
      if (lastX === null) {
        lastX = x;
        lastY = y;
      }
      const distance = Math.hypot(x - lastX, y - lastY);
      const count = Math.min(perMove, Math.ceil(distance / 4) + 1);
      for (let i = 0; i < count; i += 1) {
        const t = count === 1 ? 1 : i / (count - 1);
        spawn(lastX + (x - lastX) * t, lastY + (y - lastY) * t);
      }
      lastX = x;
      lastY = y;
    };

    const onPointerMove = (event) => {
      if (event.pointerType === "touch") return;
      trailTo(event.clientX, event.clientY, PER_MOVE);
    };

    // Touch state
    let fingerDown = false;
    let targetX = 0;
    let targetY = 0;
    let smoothX = 0;
    let smoothY = 0;
    let prevSmoothX = 0;
    let prevSmoothY = 0;
    let scrolling = false;
    let scrollTimer = 0;

    const onTouchStart = (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      fingerDown = true;
      targetX = smoothX = prevSmoothX = touch.clientX;
      targetY = smoothY = prevSmoothY = touch.clientY;
    };

    const onTouchMove = (event) => {
      const touch = event.touches[0];
      if (!touch) return;
      targetX = touch.clientX;
      targetY = touch.clientY;
    };

    const onTouchEnd = (event) => {
      if (event.touches.length === 0) {
        fingerDown = false;
        scrolling = false;
      }
    };

    // Scrolling under a held finger: mark it, so the trail keeps a steady flow
    const onScroll = () => {
      if (!fingerDown) return;
      scrolling = true;
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        scrolling = false;
      }, 120);
    };

    const updateTouch = () => {
      if (!fingerDown) return;
      prevSmoothX = smoothX;
      prevSmoothY = smoothY;
      // Ease toward the finger so the path is smooth, not jumpy
      smoothX += (targetX - smoothX) * FOLLOW;
      smoothY += (targetY - smoothY) * FOLLOW;

      const dx = smoothX - prevSmoothX;
      const dy = smoothY - prevSmoothY;
      const distance = Math.hypot(dx, dy);
      // Fill the path between frames with a few dots, so the line is continuous
      const steps = Math.min(4, Math.ceil(distance / 3));
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        spawn(prevSmoothX + dx * t, prevSmoothY + dy * t, 4);
      }

      // While the page is moving under the finger, keep a light steady flow
      if (scrolling) {
        for (let i = 0; i < SCROLL_RATE; i += 1) {
          spawn(smoothX, smoothY, 10);
        }
      }
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      updateTouch();

      for (const p of particles) {
        if (!p.active) continue;

        p.life -= 1;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.95;
        p.vy *= 0.95;

        const fade = p.life / p.maxLife;
        ctx.globalAlpha = fade * 0.8;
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
      clearTimeout(scrollTimer);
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