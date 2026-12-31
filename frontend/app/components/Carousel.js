'use client';
import { useEffect, useState } from 'react';

export default function Carousel({ slides }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setAt(i => (i + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);
  return <div className="carousel" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <figure><img src={slides[at].image} alt={slides[at].caption} /></figure>
    <nav aria-label="Slides">{slides.map((s, i) => <button key={s.image} aria-pressed={i === at} onClick={() => setAt(i)}>{s.caption}</button>)}</nav>
  </div>;
}
