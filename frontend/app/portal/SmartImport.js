'use client';
import { useRef, useState } from 'react';
import { call } from './api';
import { TEMPLATES, downloadSheet, readAny } from './excel';
import { FIELDS, guessMapping, clean, problems } from './smart';

export default function SmartImport({ members, onDone }) {
  const [sheet, setSheet] = useState(null);
  const [map, setMap] = useState({});
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const build = (data, mapping) => setRows(data.rows.map(r => ({ line: r.line, ...clean(Object.fromEntries(FIELDS.map(f => [f, r.cells[mapping[f]]]))) })));

  async function upload(e) {
    const input = e.target, file = input.files[0];
    if (!file) return;
    try {
      const data = await readAny(file), mapping = guessMapping(data.headers);
      setSheet(data); setMap(mapping); build(data, mapping); setMsg('');
      box.current.showModal();
    } catch { setMsg('Could not read that file. Save it as .xlsx and try again.'); }
    input.value = '';
  }

  // A later form response with the same email replaces the earlier one.
  const latest = new Map(rows.map(r => [r.email, r.line]));
  const existing = new Set(members.map(m => m.email));
  const checked = rows.map(r => {
    const skip = r.email && latest.get(r.email) !== r.line ? 'Repeated; the later row is used' : existing.has(r.email) ? 'Already a member' : '';
    return { ...r, skip, errors: skip ? {} : problems(r) };
  });
  const ready = checked.filter(r => !r.skip && !Object.keys(r.errors).length);
  const bad = checked.filter(r => !r.skip && Object.keys(r.errors).length);
  const edit = (line, field, value) => setRows(rows.map(r => r.line === line ? { ...r, [field]: value } : r));

  async function run() {
    if (!window.confirm(`Add ${ready.length} members? Each may be emailed a login.`)) return;
    setBusy(true);
    try {
      const values = ready.map(r => Object.fromEntries(FIELDS.map(f => [f, r[f]])));
      const { message } = await call('importMembers', { rows: values });
      await downloadSheet('new-member-passwords', ['name', 'email', 'password'], message);
      setMsg(`Added ${values.length} members.` + (bad.length ? ` ${bad.length} rows with problems were left out.` : ''));
      box.current.close();
      await onDone();
    } catch (err) {
      // The server counts the rows it received; show the row number from your file instead.
      setMsg(err.message.replace(/Row (\d+)/, (all, n) => 'Excel row ' + (ready[n - 2]?.line ?? n)));
    }
    setBusy(false);
  }

  return <div className="import"><h3>Import members from Excel</h3>
    <button onClick={() => downloadSheet('members-template', TEMPLATES.members)}>Download template</button>
    <label>Upload any members sheet (.xlsx)<input type="file" accept=".xlsx" onChange={upload} /></label>
    <p role="status">{msg}</p>
    <dialog ref={box} className="detail sheet" aria-label="Check the import">
      {sheet && <div>
        <h2>Check before importing</h2>
        <div className="mapping">{FIELDS.map(f => <label key={f}>{f}<select value={map[f]} onChange={e => { const next = { ...map, [f]: Number(e.target.value) }; setMap(next); build(sheet, next); }}>
          <option value={-1}>Not in file</option>{sheet.headers.map((h, i) => <option key={i} value={i}>{h}</option>)}</select></label>)}</div>
        <p>{ready.length} ready, {bad.length} need fixing, {checked.length - ready.length - bad.length} skipped. Edit any highlighted box.</p>
        <div className="scroll"><table><thead><tr><th>Row</th>{FIELDS.map(f => <th key={f}>{f}</th>)}</tr></thead>
          <tbody>{[...bad, ...checked.filter(r => !bad.includes(r))].map(r => <tr key={r.line} className={r.skip ? 'skipped' : ''} title={r.skip}>
            <td>{r.line}{r.skip && <small><br />{r.skip}</small>}</td>
            {FIELDS.map(f => <td key={f}><input className={r.errors[f] ? 'invalid' : ''} title={r.errors[f]} aria-label={`${f}, row ${r.line}`} value={r[f]} size={Math.max(6, r[f].length)} onChange={e => edit(r.line, f, e.target.value)} /></td>)}</tr>)}</tbody></table></div>
        <p role="status">{msg}</p>
        <button className="cta" disabled={busy || !ready.length || ready.length > 500} onClick={run}>{busy ? 'Importing…' : `Import ${ready.length} members`}</button>
        <button onClick={() => box.current.close()}>Cancel</button>
      </div>}
    </dialog></div>;
}
