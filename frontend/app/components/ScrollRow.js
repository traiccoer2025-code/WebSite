'use client';
import { useRef } from 'react';

export default function ScrollRow({ children }) {
  const row = useRef(null);
  const move = side => row.current.scrollBy({ left: side * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return <div className="rail">
    <button onClick={() => move(-1)} aria-label="Scroll left">‹</button>
    <div className="track" ref={row} tabIndex={0}>{children}</div>
    <button onClick={() => move(1)} aria-label="Scroll right">›</button>
  </div>;
}
