'use client';
import Link from 'next/link';
import { useState } from 'react';

export default function Forgot() {
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    setSending(true);
    try {
      const res = await fetch('/api/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      const out = await res.json();
      setNote(out.message || out.error);
    } catch { setNote('Could not reach the server. Please try again.'); }
    setSending(false);
  }
  return <div className="login"><form onSubmit={submit}><h1 className="small">Forgot password</h1>
    <p className="muted">Enter your member email and we will send you a temporary password.</p>
    <label>Email<input name="email" type="email" required /></label>
    <button className="cta" disabled={sending}>{sending ? 'Sending…' : 'Email me a new password'}</button>
    <p role="status">{note}</p><Link href="/portal">Back to login</Link></form></div>;
}
