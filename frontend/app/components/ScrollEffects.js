'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

export default function ScrollEffects() {
  const path = usePathname();
  const [progress, setProgress] = useState(0);
  const [down, setDown] = useState(false);
  useEffect(() => {
    const onScroll = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(room > 0 ? window.scrollY / room : 0);
      setDown(window.scrollY > 400);
      document.querySelector('.bar')?.classList.toggle('scrolled', window.scrollY > 10);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    // Sections slide in the first time they come into view.
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); seen.unobserve(e.target); }
    }), { threshold: 0.05 });
    document.querySelectorAll('.reveal').forEach(el => { el.classList.add('waiting'); seen.observe(el); });
    return () => { window.removeEventListener('scroll', onScroll); seen.disconnect(); };
  }, [path]);
  return <>
    <div className="progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
    {down && <button className="top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">↑</button>}
  </>;
}
