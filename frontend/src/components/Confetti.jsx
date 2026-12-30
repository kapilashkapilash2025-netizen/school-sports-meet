import { useEffect, useRef } from "react";

const COLORS = ["#f2c94c", "#ffffff", "#e5484d", "#2f9e57", "#2f7fe0", "#ffb020"];

export default function Confetti() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const pieces = Array.from({ length: 260 }, (_, i) => ({
      x: Math.random(),
      y: -Math.random() * 1.2,
      speed: 0.12 + Math.random() * 0.2,
      sway: Math.random() * Math.PI * 2,
      size: 0.006 + Math.random() * 0.009,
      spin: 2 + Math.random() * 6,
      color: COLORS[i % COLORS.length]
    }));

    let frame = 0;
    let last = performance.now();
    const draw = (now) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        p.y += p.speed * delta;
        p.sway += delta * p.spin;
        if (p.y > 1.05) p.y = -0.05;
        const size = p.size * canvas.width;
        ctx.save();
        ctx.translate((p.x + Math.sin(p.sway / 3) * 0.015) * canvas.width, p.y * canvas.height);
        ctx.rotate(p.sway / 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(-size / 2, -size / 4, size, (size / 2) * Math.abs(Math.cos(p.sway)) + 1);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className="cer-confetti" aria-hidden="true" />;
}
