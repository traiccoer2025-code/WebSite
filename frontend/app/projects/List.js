'use client';
import { useState } from 'react';
import ProjectCards from '../components/ProjectCards';

export default function List({ projects }) {
  const [term, setTerm] = useState('');
  const [kind, setKind] = useState('');
  const shown = projects.filter(p => (!kind || p.kind === kind) && [p.title, p.description, ...p.team.map(m => m.name)].join(' ').toLowerCase().includes(term.trim().toLowerCase()));
  return <>
    <div className="finder"><input type="search" value={term} onChange={e => setTerm(e.target.value)} placeholder="Search by title or team member" aria-label="Search projects" />
      <select value={kind} onChange={e => setKind(e.target.value)} aria-label="Filter by type"><option value="">All types</option><option value="software">Software</option><option value="hardware">Hardware</option></select></div>
    {shown.length ? <ProjectCards projects={shown} /> : <p className="muted">No projects found.</p>}
  </>;
}
