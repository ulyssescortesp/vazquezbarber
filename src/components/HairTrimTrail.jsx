import { useEffect, useRef } from 'react';

const HAIR_SHADES = [
  '#171412',
  '#231D1A',
  '#2F2621',
  '#3D3129',
  '#4A3B31',
  '#1F1B18',
];

export default function HairTrimTrail() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const isPointerFine = window.matchMedia('(pointer: fine)').matches;
    if (!isPointerFine) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const strands = [];
    let rafId = null;
    let lastX = null;
    let lastY = null;

    function spawnStrand(x, y, burst = false) {
      if (strands.length > 260) strands.shift();

      const isShortTrim = Math.random() < 0.45;
      const length = isShortTrim
        ? 3.5 + Math.random() * 4.5
        : 8 + Math.random() * 8.5;

      // Real hair is very fine and gently curved
      const thickness = 0.45 + Math.random() * 0.5;
      const curve = (Math.random() - 0.5) * (length * 0.55);
      const spreadX = burst ? 2.6 : 1.3;

      strands.push({
        x: x + (Math.random() - 0.5) * (burst ? 14 : 10),
        y: y + (Math.random() - 0.5) * (burst ? 10 : 8),
        vx: (Math.random() - 0.5) * spreadX,
        vy: burst ? -0.7 - Math.random() * 1.1 : 0.1 + Math.random() * 0.55,
        // Light air-drag gravity so fine hair drifts down realistically
        gravity: 0.022 + Math.random() * 0.024,
        terminalVy: 1.35 + Math.random() * 0.9,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.045 + Math.random() * 0.045,
        swayAmp: 0.25 + Math.random() * 0.45,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.075,
        length,
        curve,
        thickness,
        color: HAIR_SHADES[Math.floor(Math.random() * HAIR_SHADES.length)],
        alpha: 0.48 + Math.random() * 0.3,
        life: 0,
        maxLife: 58 + Math.random() * 42,
      });
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);

      for (let i = strands.length - 1; i >= 0; i--) {
        const s = strands[i];
        s.life += 1;
        if (s.life >= s.maxLife) {
          strands.splice(i, 1);
          continue;
        }

        s.swayPhase += s.swaySpeed;
        s.vy = Math.min(s.vy + s.gravity, s.terminalVy);
        s.vx *= 0.975;
        s.x += s.vx + Math.sin(s.swayPhase) * s.swayAmp;
        s.y += s.vy;
        s.angle += s.spin;

        const t = s.life / s.maxLife;
        // Stay visible while drifting, then fade smoothly near the end
        const fade = t < 0.55 ? 1 : 1 - (t - 0.55) / 0.45;
        const opacity = Math.max(0, s.alpha * fade);

        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.thickness;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(-s.length / 2, 0);
        ctx.quadraticCurveTo(0, s.curve, s.length / 2, 0);
        ctx.stroke();
        ctx.restore();
      }

      if (strands.length > 0) {
        rafId = window.requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    function ensureLoop() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(animate);
      }
    }

    const onMouseMove = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      if (lastX === null || lastY === null) {
        lastX = x;
        lastY = y;
        return;
      }

      const dist = Math.hypot(x - lastX, y - lastY);
      if (dist >= 10) {
        const count = dist > 40 ? 4 : dist > 22 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const ratio = i / count;
          const sx = lastX + (x - lastX) * ratio;
          const sy = lastY + (y - lastY) * ratio;
          spawnStrand(sx, sy, false);
        }
        lastX = x;
        lastY = y;
        ensureLoop();
      }
    };

    const onMouseDown = (e) => {
      for (let i = 0; i < 12; i++) {
        spawnStrand(e.clientX, e.clientY, true);
      }
      ensureLoop();
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('mousedown', onMouseDown, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60]"
    />
  );
}
