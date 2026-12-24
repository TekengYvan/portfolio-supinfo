import { useEffect, useRef, useState } from "react";

const introDuration = 3500;

export function Intro() {
  const dialog = useRef(null);
  const [visible, setVisible] = useState(() =>
    location.pathname === "/" && !location.hash && !location.search && !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
  useEffect(() => {
    if (!visible) return;
    const node = dialog.current;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const dismiss = () => setVisible(false);
    node.showModal();
    const timer = setTimeout(dismiss, introDuration);
    motion.addEventListener("change", dismiss);
    window.addEventListener("hashchange", dismiss);
    return () => {
      clearTimeout(timer);
      motion.removeEventListener("change", dismiss);
      window.removeEventListener("hashchange", dismiss);
    };
  }, [visible]);
  if (!visible) return null;
  return (
    <dialog ref={dialog} className="yt-intro" aria-label="Introduction"
      onCancel={() => setVisible(false)} style={{ "--duration": introDuration + "ms" }}>
      <svg className="intro-mark" viewBox="-100 -100 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="orbit-light" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop stopColor="#62e5dc" stopOpacity=".32" />
            <stop offset="1" stopColor="#80fff0" />
          </linearGradient>
        </defs>
        {[-32, 32].map((angle, index) => (
          <g key={angle} transform={`rotate(${angle})`} className="intro-orbit">
            <ellipse rx="96" ry="49" fill="none" stroke="url(#orbit-light)" strokeWidth="1.5" />
            <g>
              <circle r="7" fill="#59fff0" opacity=".14" />
              <circle r="3" fill="#e4fffd" />
              <animateMotion
                dur={introDuration + "ms"}
                path={index
                  ? "M-96 0 A96 49 0 1 0 96 0 A96 49 0 1 0 -96 0"
                  : "M96 0 A96 49 0 1 1 -96 0 A96 49 0 1 1 96 0"}
                fill="freeze"
              />
            </g>
          </g>
        ))}
        <path d="M-37 -34H-18L0 -5L18 -34H37L9 10V34H-9V10Z" />
        <path d="M-32 -34H32V-18H9V34H-9V-18H-32Z" />
      </svg>
    </dialog>
  );
}

export function ParticleField() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const hero = canvas.parentElement;
    const copy = hero.querySelector(".hero-copy");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width, height, points, frame, active = false, last = 0;
    let pointer = null;
    function size() {
      width = copy.offsetWidth;
      height = copy.offsetHeight;
      const ratio = Math.min(devicePixelRatio, 2);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      points = Array.from({ length: Math.min(72, Math.ceil(width * height / 8500)) }, () => ({
        x: Math.random() * width, y: Math.random() * height, phase: Math.random() * 6.28,
      }));
    }
    function paint(time) {
      frame = requestAnimationFrame(paint);
      if (time - last < 32) return;
      last = time;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ctx.strokeStyle = getComputedStyle(canvas).color;
      const nodes = points.map(({ x, y, phase }) => {
        x += 16 * Math.cos(time / 2900 + phase);
        y += 19 * Math.sin(time / 3400 + 2 * phase);
        if (pointer) {
          const pull = .28 * Math.max(0, 1 - Math.hypot(pointer.x - x, pointer.y - y) / 185);
          x += (pointer.x - x) * pull;
          y += (pointer.y - y) * pull;
        }
        return { x, y };
      });
      if (pointer) nodes.push(pointer);
      nodes.forEach((a, i) => {
        ctx.globalAlpha = a === pointer ? .7 : .42;
        ctx.beginPath();
        ctx.arc(a.x, a.y, a === pointer ? 3 : 1.7, 0, Math.PI * 2);
        ctx.fill();
        for (let j = 0; j < i; j++) {
          const b = nodes[j];
          const distance = Math.hypot(a.x - b.x, a.y - b.y);
          const strength = 1 - distance / (a === pointer ? 170 : 130);
          if (strength <= 0) continue;
          ctx.globalAlpha = strength * (a === pointer ? .72 : .28);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      });
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (active && !reduced.matches) frame = requestAnimationFrame(paint);
    }
    function move(e) {
      const box = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
    }
    function clear() { pointer = null; }
    const resize = new ResizeObserver(size);
    const visibility = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      sync();
    });
    size();
    resize.observe(copy);
    visibility.observe(canvas);
    reduced.addEventListener("change", sync);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", clear);
    hero.addEventListener("pointercancel", clear);
    return () => {
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      reduced.removeEventListener("change", sync);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", clear);
      hero.removeEventListener("pointercancel", clear);
    };
  }, []);
  return <canvas className="particle-field" ref={ref} aria-hidden="true" />;
}
