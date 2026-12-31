'use client';
import { useEffect, useRef, useState } from 'react';

// Counts from zero the first time the number scrolls into view.
export default function CountUp({ to }) {
  const [value, setValue] = useState(to);
  const node = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      const start = performance.now();
      const step = now => { const t = Math.min(1, (now - start) / 1200); setValue(Math.round(to * (1 - (1 - t) ** 3))); if (t < 1) frame = requestAnimationFrame(step); };
      frame = requestAnimationFrame(step);
    });
    seen.observe(node.current);
    return () => { seen.disconnect(); cancelAnimationFrame(frame); };
  }, [to]);
  return <span ref={node}>{value}</span>;
}
