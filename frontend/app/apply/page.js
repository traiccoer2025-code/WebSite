'use client';
import { useRef, useState } from 'react';
import { site } from '@/content/site';

export default function Apply() {
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const popup = useRef(null);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    setNote('');
    try {
      const res = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const out = await res.json();
      if (!res.ok) return setNote(out.error);
      form.reset();
      popup.current.showModal();
    } catch {
      setNote('Could not reach the server. Please try again.');
    } finally {
      setSending(false);
    }
  }
  const fields = [['name', 'Name'], ['email', 'Email', 'email'], ['phone', 'Phone', 'tel'], ['year', 'Year', 'number'], ['course', 'Course'], ['specialization', 'Specialization']];
  return <div className="apply"><form onSubmit={submit}>
    <header><h1>{site.apply.title}</h1><p className="muted">{site.apply.subtitle ?? 'Tell us about yourself. Fields marked * are required.'}</p></header>
    {fields.map(([name, label, type = 'text']) => <label key={name}><span>{label}<b className="req"> *</b></span><input name={name} type={type} required maxLength={100} min={type === 'number' ? 1 : undefined} max={type === 'number' ? 6 : undefined} /></label>)}
    <label><span>Residence<b className="req"> *</b></span><select name="residence"><option value="hosteller">Hosteller</option><option value="day_scholar">Day scholar</option></select></label>
    <label className="full">Why do you want to join?<textarea name="message" rows={4} maxLength={1000} /></label>
    <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999 }} />
    <button className="cta" disabled={sending}>{sending ? 'Sending…' : 'Send application'}</button><p role="status">{note}</p></form>
    <dialog ref={popup} className="popup" aria-labelledby="popup-title">
      <div className="tick" aria-hidden="true">✓</div>
      <h2 id="popup-title">{site.apply.popupTitle}</h2>
      <p>{site.apply.done}</p>
      <form method="dialog"><button className="cta">OK</button></form>
    </dialog></div>;
}
