'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { call } from '../portal/api';
import { ImageButton } from '../portal/media';

export default function AddAlumni() {
  const [me, setMe] = useState();
  const [note, setNote] = useState('');
  const [image, setImage] = useState(null);
  useEffect(() => { call('state').then(d => setMe(d.me)).catch(() => setMe(null)); }, []);
  if (me === undefined) return <p>Loading…</p>;
  if (!me || me.role === 'member') return <p>Only club admins can use this page. <Link href="/portal">Log in</Link></p>;
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget, values = Object.fromEntries(new FormData(form));
    try {
      await call('addAlumni', { ...values, image });
      setNote(values.name + ' added to Alumni');
      form.reset(); setImage(null);
    } catch (err) { setNote(err.message); }
  }
  const field = (name, label, type = 'text', required) => <label key={name}><span>{label}{required && <b className="req"> *</b>}</span><input name={name} type={type} required={required} /></label>;
  return <div className="portal"><p className="eyebrow">Temporary</p><h2 className="title">Add alumni</h2>
    <form onSubmit={submit}>
      {field('name', 'Name', 'text', true)}{field('email', 'Email', 'email', true)}{field('timeline', 'Timeline (e.g. 2019-23)', 'text', true)}
      <label><span>Last position<b className="req"> *</b></span><select name="role"><option value="member">Member</option><option value="co_coordinator">Co-coordinator</option><option value="convener">Convener</option><option value="coordinator">Coordinator</option></select></label>
      {field('course', 'Course')}{field('specialization', 'Specialization')}{field('phone', 'Phone', 'tel')}
      <label className="full">Work and contribution<textarea name="contribution" rows={3} /></label>
      <div><ImageButton label={image ? 'Change photo' : 'Add photo'} onPick={setImage} />{image && <img className="avatar" src={image} alt="Preview" />}</div>
      <button className="cta">Add alumni</button><p role="status">{note}</p></form>
    <Link href="/portal">Back to portal</Link></div>;
}
