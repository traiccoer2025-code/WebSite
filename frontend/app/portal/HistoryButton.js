'use client';
import { useRef } from 'react';
import RoleHistory from '../components/RoleHistory';

export default function HistoryButton({ member, canEdit, run }) {
  const box = useRef(null);
  async function add(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run('addRole', { id: member.id, ...Object.fromEntries(new FormData(form)) })) form.reset();
  }
  return <><button onClick={() => box.current.showModal()}>History</button>
    <dialog ref={box} className="detail" aria-label={'Role history of ' + member.name}><div>
      <h2>{member.name}</h2>
      <RoleHistory history={member.history} onRemove={canEdit ? id => window.confirm('Remove this entry?') && run('removeRole', { id }) : null} />
      {canEdit && <form className="earlier" onSubmit={add}><h3>Add an earlier role</h3>
        <label>Role<select name="role"><option value="member">Member</option><option value="co_coordinator">Co-coordinator</option><option value="convener">Convener</option><option value="coordinator">Coordinator</option></select></label>
        <label>From<input name="from" type="month" required /></label><label>To<input name="to" type="month" required /></label>
        <button className="cta">Add</button></form>}
      <button onClick={() => box.current.close()}>Close</button>
    </div></dialog></>;
}
