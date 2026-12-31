'use client';
import { useEffect, useState } from 'react';
import PasswordInput from '../components/PasswordInput';
import { call } from './api';
import RoleHistory from '../components/RoleHistory';
import { ImageButton } from './media';

const Req = () => <b className="req" aria-hidden="true"> *</b>;

export function Profile({ me, run }) {
  const [editing, setEditing] = useState(null);
  const fields = [['name', 'Name'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['year', 'Year', 'number'], ['course', 'Course'], ['specialization', 'Specialization'], ['residence', 'Residence']];
  const shown = key => String(me[key] ?? '').replace('day_scholar', 'day scholar') || 'Not added';
  async function save(e) {
    e.preventDefault();
    if (await run('updateProfile', Object.fromEntries(new FormData(e.currentTarget)))) setEditing(null);
  }
  return <>
    <p className="eyebrow">Profile</p><h2 className="title">Your profile</h2>
    <div className="card profile">
      {me.photo_url ? <img className="avatar" src={me.photo_url + '?tr=w-160,h-160'} alt={me.name} /> : <div className="avatar">{me.name[0]}</div>}
      <ImageButton label={me.photo_url ? 'Change photo' : 'Add photo'} onPick={image => run('setImage', { kind: 'member', id: me.id, image })} />
      <p className="muted">{me.role.replace('_', '-')}{me.joining_year && ` · Joined ${me.joining_year} · Graduating ${me.graduation_year}`}</p>
      {fields.map(([key, label, type = 'text']) => editing === key
        ? <form className="row" key={key} onSubmit={save}>
          <label>{label}{key === 'residence'
            ? <select name={key} defaultValue={me[key] ?? 'hosteller'} autoFocus><option value="hosteller">Hosteller</option><option value="day_scholar">Day scholar</option></select>
            : <input name={key} type={type} defaultValue={me[key] ?? ''} required={key === 'name' || key === 'email'} autoFocus />}</label>
          {key === 'email' && <label>Current password<PasswordInput name="current" /></label>}
          <button className="cta">Save</button><button type="button" onClick={() => setEditing(null)}>Cancel</button></form>
        : <div className="row" key={key}><span className="muted">{label}</span><span>{shown(key)}</span><button onClick={() => setEditing(key)} aria-label={'Edit ' + label}>Edit</button></div>)}
      <p className="muted">Role history</p><RoleHistory history={me.history} />
    </div>
  </>;
}

export function ProjectForm({ components, run, project, onDone }) {
  const [parts, setParts] = useState(project?.components_used ?? []);
  const [image, setImage] = useState(null);
  const change = (i, key, value) => setParts(parts.map((p, n) => n === i ? { ...p, [key]: value } : p));
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = { ...Object.fromEntries(new FormData(form)), components: parts, image };
    if (!await run(project ? 'editProject' : 'addProject', project ? { ...values, id: project.id } : values)) return;
    if (project) return onDone();
    form.reset(); setParts([]); setImage(null);
  }
  return <form onSubmit={submit}><h3>{project ? 'Edit project' : 'Register a project'}</h3>
    <label><span>Title<Req /></span><input name="title" required defaultValue={project?.title} /></label>
    <label><span>Type<Req /></span><select name="kind" required defaultValue={project?.kind ?? ''}><option value="" disabled>Choose one</option><option value="software">Software</option><option value="hardware">Hardware</option></select></label>
    <label className="full">Description<textarea name="description" rows={3} defaultValue={project?.description ?? ''} /></label>
    <label>Hyperlink<input name="link" type="url" placeholder="https://" defaultValue={project?.link ?? ''} /></label>
    <datalist id="parts">{components.map(c => <option key={c.id} value={c.name} />)}</datalist>
    {parts.map((p, i) => <div className="part" key={i}>
      <input list="parts" aria-label="Component" placeholder="Component *" required value={p.name} onChange={e => change(i, 'name', e.target.value)} />
      <input type="number" min="1" aria-label="Quantity" placeholder="Qty *" required value={p.quantity} onChange={e => change(i, 'quantity', e.target.value)} />
      <button type="button" onClick={() => setParts(parts.filter((_, n) => n !== i))}>Remove</button></div>)}
    <button type="button" onClick={() => setParts([...parts, { name: '', quantity: 1 }])}>Add component used</button>
    <div><ImageButton label={image ? 'Change screenshot' : 'Add screenshot'} onPick={setImage} />{image && <img className="photo" src={image} alt="Screenshot preview" />}</div>
    <button className="cta">{project ? 'Save project' : 'Register project'}</button>
    {project && <button type="button" onClick={onDone}>Cancel</button>}</form>;
}

export function Activity() {
  const [filter, setFilter] = useState({});
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], total: 0, names: [], actions: [] });
  const [error, setError] = useState('');
  useEffect(() => { call('activity?' + new URLSearchParams({ ...filter, page })).then(d => { setData(d); setError(''); }).catch(e => setError(e.message)); }, [filter, page]);
  const pages = Math.max(1, Math.ceil(data.total / 20));
  const apply = values => { setFilter(values); setPage(1); };
  const pick = (name, label, list) => <select name={name} aria-label={label}><option value="">All {label}</option>{list.map(v => <option key={v}>{v}</option>)}</select>;
  return <>
    <form className="filters" onSubmit={e => { e.preventDefault(); apply(Object.fromEntries(new FormData(e.currentTarget))); }} onReset={() => apply({})}>
      <input type="search" name="q" placeholder="Search name or action" aria-label="Search name or action" />
      {pick('name', 'names', data.names)}{pick('action', 'actions', data.actions)}
      <input type="date" name="date" aria-label="Date" />
      <button className="cta">Search</button><button type="reset">Clear</button></form>
    <p role="status">{error}</p>
    <div className="scroll"><table><thead><tr><th>Date</th><th>Name</th><th>Action</th><th>Details</th></tr></thead>
      <tbody>{data.rows.map(r => <tr key={r.id}><td>{r.at}</td><td>{r.name}</td><td>{r.action}</td><td>{r.details}</td></tr>)}</tbody></table></div>
    {!data.rows.length && <p className="muted">No matching activity.</p>}
    <div className="pager"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page} of {pages} ({data.total})</span><button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button></div>
  </>;
}
