'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { design } from '@/content/design';

export default function Announcement() {
  const [show, setShow] = useState(true);
  useEffect(() => { try { if (sessionStorage.getItem('announcement') === 'closed') setShow(false); } catch {} }, []);
  if (!show) return null;
  const a = design.announcement;
  const close = () => { setShow(false); try { sessionStorage.setItem('announcement', 'closed'); } catch {} };
  return <div className="announce"><span className="badge-line">{a.badge}</span><span>{a.text}</span><Link href="/apply">{a.link} →</Link>
    <button onClick={close} aria-label="Dismiss announcement">×</button></div>;
}
