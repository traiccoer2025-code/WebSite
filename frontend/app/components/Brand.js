'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { site } from '@/content/site';

// Fades between the club and the university every 4 seconds.
export default function Brand() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt(i => (i + 1) % site.brands.length), 4000);
    return () => clearInterval(timer);
  }, []);
  return <Link href="/" className="brand">{site.brands.map((b, i) => <span key={b.name} className={[i === at && 'on', b.hideName && 'wide'].filter(Boolean).join(' ')} aria-hidden={i !== at}>
    {/* A missing logo file leaves only the name. */}
    <img src={b.logo} alt={b.hideName ? b.name : ''} ref={img => { if (img?.complete && !img.naturalWidth) img.style.display = 'none'; }} onError={e => { e.currentTarget.style.display = 'none'; }} />{!b.hideName && b.name}</span>)}</Link>;
}
