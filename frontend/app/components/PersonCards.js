'use client';
import { useRef, useState } from 'react';
import MemberCard from './MemberCard';
import ProjectDetail from './ProjectDetail';
import RoleHistory from './RoleHistory';
import ScrollRow from './ScrollRow';

export default function PersonCards({ people, projects, row }) {
  const [person, setPerson] = useState(null);
  const [project, setProject] = useState(null);
  const box = useRef(null);
  const open = p => { setPerson(p); setProject(null); box.current.showModal(); };
  const theirs = person ? projects.filter(p => p.team.some(m => m.id === person.id)) : [];
  const cards = people.map(p => <div key={p.id} className="clickable" role="button" tabIndex={0} aria-haspopup="dialog" onClick={() => open(p)}
    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(p); } }}><MemberCard person={p} /></div>);
  return <>
    {row ? <ScrollRow>{cards}</ScrollRow> : <div className="grid people">{cards}</div>}
    <dialog ref={box} className="detail" aria-label="Details" onClick={e => e.target === box.current && box.current.close()}>
      {person && <div>
        {project ? <><button onClick={() => setProject(null)}>← {person.name}</button><ProjectDetail project={project} /></> : <>
          <h2>{person.name}</h2>
          <p className="level">{person.role.replace('_', '-')}</p>
          <dl className="facts">{[['Branch', person.specialization], ['Course', person.course], ['Joining year', person.joining_year], ['Graduation year', person.graduation_year], ['Contribution', person.contribution]]
            .filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {person.history?.length > 0 && <><h3>Role history</h3><RoleHistory history={person.history} /></>}
          <h3>Projects</h3>
          {theirs.length ? <ul className="links">{theirs.map(p => <li key={p.id}><button onClick={() => setProject(p)}>{p.title}{p.team.some(m => m.id === person.id && m.leader) && <small> Team leader</small>} →</button></li>)}</ul>
            : <p className="muted">No completed projects yet.</p>}
        </>}
        <button onClick={() => box.current.close()}>Close</button>
      </div>}
    </dialog>
  </>;
}
