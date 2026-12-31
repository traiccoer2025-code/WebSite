'use client';
import { useRef, useState } from 'react';
import ProjectDetail from './ProjectDetail';

export default function ProjectCards({ projects }) {
  const [open, setOpen] = useState(null);
  const box = useRef(null);
  return <>
    <div className="grid">{projects.map(p => <button className="project" key={p.id} onClick={() => { setOpen(p); box.current.showModal(); }} aria-haspopup="dialog">
      <span className="cover">{p.image_url ? <img src={p.image_url + '?tr=w-640,h-400'} alt="" loading="lazy" /> : <b>{p.title[0]}</b>}</span>
      <span className="body">{p.kind && <small>{p.kind}</small>}<strong>{p.title}</strong><span className="clamp">{p.description}</span><em>View details →</em></span>
    </button>)}</div>
    <dialog ref={box} className="detail" aria-label="Project details" onClick={e => e.target === box.current && box.current.close()}>
      {open && <div><ProjectDetail project={open} /><button onClick={() => box.current.close()}>Close</button></div>}
    </dialog>
  </>;
}
