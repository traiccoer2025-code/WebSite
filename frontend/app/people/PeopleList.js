'use client';
import { useState } from 'react';
import PersonCards from '../components/PersonCards';

const SETS = {
  members: [['year', 'years', v => 'Year ' + v], ['timeline', 'timelines', v => v], ['specialization', 'branches', v => v]],
  alumni: [['graduation_year', 'graduation years', v => v], ['timeline', 'timelines', v => v], ['specialization', 'branches', v => v]]
};

export default function PeopleList({ people, projects, kind = 'members' }) {
  const FILTERS = SETS[kind];
  const [term, setTerm] = useState('');
  const [chosen, setChosen] = useState({});
  const same = v => String(v ?? '').trim().toLowerCase();
  // One entry per value, ignoring differences in capitals.
  const options = key => [...new Map(people.filter(p => p[key]).map(p => [same(p[key]), p[key]])).entries()].sort();
  const shown = people.filter(p => same([p.name, p.course, p.specialization, p.role.replace('_', '-'), p.timeline].join(' ')).includes(same(term))
    && FILTERS.every(([key]) => !chosen[key] || same(p[key]) === chosen[key]));
  return <>
    <div className="finder">
      <input type="search" value={term} onChange={e => setTerm(e.target.value)} placeholder="Search by name, course or branch" aria-label={'Search ' + kind} />
      {FILTERS.map(([key, label, text]) => <select key={key} aria-label={'Filter by ' + label} value={chosen[key] ?? ''} onChange={e => setChosen({ ...chosen, [key]: e.target.value })}>
        <option value="">All {label}</option>{options(key).map(([value, shownValue]) => <option key={value} value={value}>{text(shownValue)}</option>)}</select>)}
      <button onClick={() => { setTerm(''); setChosen({}); }}>Clear</button>
    </div>
    <p className="muted" role="status">{shown.length} of {people.length} {kind}</p>
    <PersonCards people={shown} projects={projects} />
  </>;
}
