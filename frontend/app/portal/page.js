'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import PasswordInput from '../components/PasswordInput';
import { ImageButton, PublishForm } from './media';
import HistoryButton from './HistoryButton';
import SmartImport from './SmartImport';
import { call } from './api';
import { Profile, ProjectForm, Activity } from './panels';
import { TEMPLATES, downloadSheet, readSheet } from './excel';

function Form({ title, fields, button, onSubmit }) {
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await onSubmit(Object.fromEntries(new FormData(form)))) form.reset();
  }
  return <form onSubmit={submit}><h3>{title}</h3>
    {fields.map(([name, label, type = 'text', optional]) => <label key={name}>{label}
      {Array.isArray(type) ? <select name={name} required>{type.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        : type === 'password' ? <PasswordInput name={name} />
        : <input name={name} type={type} required={!optional} min={type === 'number' ? 0 : undefined} />}
    </label>)}
    <button className="cta">{button}</button></form>;
}

function Table({ rows, cols, actions, search, edit = {}, onEdit, render = {} }) {
  const [term, setTerm] = useState('');
  const shown = rows.filter(r => Object.values(r).join(' ').replaceAll('_', ' ').toLowerCase().includes(term.trim().toLowerCase()));
  // Saves a single cell when you leave it or press Enter; Escape undoes.
  const cell = (r, c) => <input key={String(r[c])} className="cell" type={edit[c]} min="0" defaultValue={r[c] ?? ''} aria-label={c + ' of ' + r.name}
    onKeyDown={e => { if (e.key === 'Escape') e.target.value = r[c] ?? ''; if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); }}
    onBlur={async e => { const input = e.target; if (input.value !== String(r[c] ?? '') && !await onEdit(r, c, input.value)) input.value = r[c] ?? ''; }} />;
  return <>
    {search && <input type="search" className="search" placeholder={search} aria-label={search} value={term} onChange={e => setTerm(e.target.value)} />}
    {!shown.length ? <p className="muted">{term ? 'No matches.' : 'Nothing here yet.'}</p> :
      <div className="scroll"><table><thead><tr>{cols.map(c => <th key={c}>{c.replace('_', ' ')}</th>)}{actions && <th />}</tr></thead>
        <tbody>{shown.map((r, i) => <tr key={r.id ?? i}>{cols.map(c => <td key={c}>{render[c] ? render[c](r) : edit[c] ? cell(r, c) : String(r[c] ?? '').replace('_', ' ')}</td>)}{actions && <td><div className="actions">{actions(r)}</div></td>}</tr>)}</tbody></table></div>}
  </>;
}

function TeamDialog({ project, stock, members, run, onClose }) {
  const box = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => { box.current.showModal(); }, []);
  const people = stock ? members : project.team;
  const save = async (action, body) => { if (await run(action, body)) box.current.close(); else setError('Not saved. See the message below.'); };
  return <dialog ref={box} className="popup" onClose={onClose}>
    <h2>{project.title}</h2>
    <label>Team leader<select defaultValue={project.leader_id} onChange={e => save('setLeader', { id: project.id, member_id: e.target.value })}>
      {people.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
    {!stock && people.length < 2 && <p className="muted">Invite members first. They can lead after joining.</p>}
    {project.is_leader && <form onSubmit={e => { e.preventDefault(); save('invite', { id: project.id, email: new FormData(e.currentTarget).get('email') }); }}>
      <label>Invite by email<input name="email" type="email" required /></label><button className="cta">Send invite</button></form>}
    <p role="status">{error}</p>
    <button onClick={() => box.current.close()}>Close</button>
  </dialog>;
}

function Import({ kind, action, onDone }) {
  const [msg, setMsg] = useState('');
  async function upload(e) {
    const input = e.target, file = input.files[0];
    if (!file) return;
    setMsg('Importing…');
    try {
      const rows = await readSheet(file, TEMPLATES[kind]);
      const { message } = await call(action, { rows });
      if (kind === 'members') await downloadSheet('new-member-passwords', ['name', 'email', 'password'], message);
      setMsg(`Imported ${rows.length} rows.` + (kind === 'members' ? ' Login details are emailed if email is set up. A backup file of passwords was downloaded; keep it private.' : ''));
      await onDone();
    } catch (err) { setMsg(err.message); }
    input.value = '';
  }
  return <div className="import"><h3>Import from Excel</h3>
    <button onClick={() => downloadSheet(kind + '-template', TEMPLATES[kind])}>Download template</button>
    <label>Upload filled template (.xlsx)<input type="file" accept=".xlsx" onChange={upload} /></label>
    <p role="status">{msg}</p></div>;
}

export default function Portal() {
  const [data, setData] = useState();
  const [tab, setTab] = useState('projects');
  const [note, setNote] = useState('');
  const [teamOf, setTeamOf] = useState(null);
  const [editing, setEditing] = useState(null);
  const load = useCallback(() => call('state').then(setData).catch(e => { setData(null); if (e.status !== 401) setNote(e.message); }), []);
  useEffect(() => { load(); }, [load]);
  const run = async (action, body = {}) => {
    try { const { message } = await call(action, body); await load(); setNote(message || 'Saved'); return true; }
    catch (e) { setNote(e.message); return false; }
  };
  const ask = (question, then) => { const v = window.prompt(question); if (v !== null) then(v); };

  if (data === undefined) return <p>Loading…</p>;
  if (!data) return <div className="login"><Form title="Member login" button="Log in" fields={[['email', 'Email', 'email'], ['password', 'Password', 'password']]} onSubmit={async v => { const ok = await run('login', v); if (ok) setNote(''); return ok; }} />
    <p role="status">{note}</p>
    <p><Link href="/forgot">Forgot password?</Link></p><p className="muted">Accounts are created by your coordinator or co-coordinator.</p></div>;

  const { me, projects, components, requests, members, applications, alumni } = data;
  const image = (kind, id, label) => <ImageButton label={label} onPick={img => run('setImage', { kind, id, image: img })} />;
  const stock = ['coordinator', 'co_coordinator'].includes(me.role), admin = me.role !== 'member';
  const tabs = ['projects', 'components', 'requests', admin && 'members', admin && 'applications', me.role === 'coordinator' && 'activity', 'account'].filter(Boolean);
  const open = projects.filter(p => p.status !== 'completed' && (stock || p.accepted)).map(p => [p.id, p.title]);
  const parts = components.map(c => [c.id, `${c.name} (${c.available} free)`]);
  const roles = [['member', 'Member'], ['co_coordinator', 'Co-coordinator'], ['convener', 'Convener'], ['coordinator', 'Coordinator']];
  const pick = [['project_id', 'Project', open], ['component_id', 'Component', parts], ['quantity', 'Quantity', 'number']];

  return <div className="portal">
    <h1 className="small">{me.name} <span className="muted">{me.role.replace('_', '-')}</span></h1>
    <div className="tabs">{tabs.map(t => <button key={t} aria-pressed={t === tab} onClick={() => { setTab(t); setNote(''); }}>{t}</button>)}
      <button onClick={async () => { await call('logout', {}); setData(null); }}>Log out</button></div>
    {note && <p role="status" className="toast" onClick={() => setNote('')}>{note}</p>}
    {tab === 'projects' && <>
      <Table rows={projects} cols={['title', 'kind', 'description', 'components', 'status', 'leader']}
        render={{
          kind: p => p.kind || <span className="muted">Not set</span>,
          components: p => (admin || p.accepted) && p.components_used?.map(c => <div key={c.name}>{c.name} × {c.quantity}</div>),
          ...(stock && { status: p => <select aria-label="Status" value={p.status} onChange={e => run('setStatus', { id: p.id, status: e.target.value })}>{['new', 'running', 'completed'].map(x => <option key={x}>{x}</option>)}</select> })
        }}
        actions={p => <>
          {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer">Open link</a>}
          {p.accepted === false && <button onClick={() => run('join', { id: p.id })}>Join team</button>}
          {(stock || p.is_leader) && <>{image('project', p.id, p.image_url ? 'Change image' : 'Add image')}<button onClick={() => setTeamOf(p.id)}>Team</button><button onClick={() => setEditing(p.id)}>Edit</button></>}
        </>} />
      {teamOf && <TeamDialog project={projects.find(p => p.id === teamOf)} stock={stock} members={members} run={run} onClose={() => setTeamOf(null)} />}
      {editing ? <ProjectForm key={editing} project={projects.find(p => p.id === editing)} components={components} run={run} onDone={() => setEditing(null)} />
        : <ProjectForm key="new" components={components} run={run} />}
    </>}
    {tab === 'components' && <>
      <Table rows={components} cols={admin ? ['name', 'total', 'available', 'damaged'] : ['name', 'total', 'available']} search="Search components"
        edit={stock ? { name: 'text', total: 'number', damaged: 'number' } : {}} onEdit={(c, field, value) => run('editComponent', { id: c.id, [field]: value })} />
      {stock && <Import kind="components" action="importComponents" onDone={load} />}
      {stock && <div className="forms"><Form title="Add component" button="Add component" fields={[['name', 'Name'], ['total', 'Quantity', 'number']]} onSubmit={v => run('addComponent', v)} />
        {open.length > 0 && parts.length > 0 && <Form title="Assign to a project" button="Assign" fields={pick} onSubmit={v => run('assign', v)} />}</div>}
    </>}
    {tab === 'requests' && <>
      <h3>Pending requests</h3>
      <Table rows={requests.filter(r => r.status === 'pending')} cols={['member', 'project', 'component', 'quantity', 'requested']} actions={stock ? r => <>
        <button onClick={() => run('approve', { id: r.id })}>Approve</button><button className="danger" onClick={() => run('reject', { id: r.id })}>Reject</button></> : null} />
      <h3>Request history</h3>
      <Table rows={requests.filter(r => r.status !== 'pending')} search="Search history (accepted, rejected, returned…)" cols={['member', 'project', 'component', 'quantity', 'status', 'requested', 'decided', 'decided_by']}
        render={{ status: r => <span className={'badge ' + r.status}>{r.status === 'issued' ? 'accepted' : r.status}</span> }}
        actions={stock ? r => r.status === 'issued' && <button onClick={() => run('giveBack', { id: r.id })}>Mark returned</button> : null} />
      {open.length > 0 && parts.length > 0 ? <Form title="Request a component" button="Send request" fields={pick} onSubmit={v => run('requestComponent', v)} />
        : <p className="muted">To request parts, you need an open project and listed components.</p>}
    </>}
    {tab === 'members' && <>
      <Table rows={members} search="Search members" cols={['name', 'phone', 'study', 'joining_year', 'graduation_year', 'residence', 'role']}
        edit={{ joining_year: 'number', graduation_year: 'number' }} onEdit={(m, field, value) => {
          // If the other year is still empty, assume a four-year course.
          const from = field === 'joining_year' ? value : m.joining_year || value - 4;
          const to = field === 'graduation_year' ? value : m.graduation_year || Number(value) + 4;
          return run('setTimeline', { id: m.id, timeline: value ? `${from}-${to}` : '' });
        }}
        render={{
          name: m => <>{m.name}<br /><small>{m.email}</small></>,
          study: m => [m.course, m.specialization, m.year && 'Year ' + m.year].filter(Boolean).join(' · '),
          ...(['coordinator', 'convener'].includes(me.role) && { role: m => <select aria-label="Role" value={m.role} onChange={e => run('setRole', { id: m.id, role: e.target.value })}>{roles.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select> })
        }}
        actions={m => <>
          {image('member', m.id, 'Photo')}
          <HistoryButton member={m} canEdit={['coordinator', 'convener'].includes(me.role)} run={run} />
          <button onClick={() => run('resetPassword', { id: m.id })}>Reset password</button>
          <button className="danger" onClick={() => ask(`Remove ${m.name}? Describe their contribution`, contribution => run('removeMember', { id: m.id, contribution }))}>Remove</button></>} />
      <SmartImport members={members} onDone={load} />
      <div className="forms"><Form title="Add member" button="Add member" fields={[['name', 'Name'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['year', 'Year', 'number'], ['course', 'Course'], ['specialization', 'Specialization'], ['joining_year', 'Joining year', 'number'], ['graduation_year', 'Expected graduation year', 'number'], ['residence', 'Residence', [['hosteller', 'Hosteller'], ['day_scholar', 'Day scholar']]]]} onSubmit={v => run('addMember', { ...v, timeline: `${v.joining_year}-${v.graduation_year}` })} />
        {stock && <PublishForm onSubmit={v => run('publish', v)} />}</div>
    </>}
    {tab === 'members' && <><h3>Alumni</h3><Table rows={alumni} cols={['name', 'role', 'contribution']} search="Search alumni" actions={m => <>{image('member', m.id, m.photo_url ? 'Change photo' : 'Add photo')}<HistoryButton member={m} canEdit={['coordinator', 'convener'].includes(me.role)} run={run} /></>} /></>}
    {tab === 'members' && <p><Link href="/add-alumni">Add past alumni (temporary page)</Link></p>}
    {tab === 'applications' && <Table rows={applications} cols={['name', 'email', 'phone', 'year', 'course', 'specialization', 'residence', 'message']} actions={a => <>
      <button onClick={() => run('decide', { id: a.id, accept: true })}>Accept</button><button onClick={() => run('decide', { id: a.id, accept: false })}>Reject</button></>} />}
    {tab === 'activity' && <Activity />}
    {tab === 'account' && <Profile key={me.email} me={me} run={run} />}
    {tab === 'account' && <Form title="Change password" button="Change password" fields={[['current', 'Current password', 'password'], ['password', 'New password (8+ characters)', 'password']]} onSubmit={v => run('changePassword', v)} />}
  </div>;
}
