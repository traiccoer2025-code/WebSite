import pool, { q } from './db.js';
import { mailReady, sendCredentials } from './mail.js';
import { HISTORY } from './history.js';
import { clean, uploadImage } from './content.js';
import { hash, matches, random } from './password.js';

export const ADMINS = ['coordinator', 'co_coordinator', 'convener'];
const STOCK = ['coordinator', 'co_coordinator'];
const ANY = [...ADMINS, 'member'];
const ROLES = ANY;
export const fail = (message, status = 400) => { throw Object.assign(new Error(message), { status }); };
const text = (v, field) => String(v ?? '').trim() || fail(field + ' is required');

// Coordinators can act on anyone, co-coordinators only on members. A coordinator must always remain.
async function target(me, id) {
  const [t] = await q('SELECT id,role FROM members WHERE id=$1 AND left_at IS NULL', [id]);
  if (!t) fail('No active member found', 404);
  if (me.role === 'co_coordinator' && t.role !== 'member') fail('You can only manage members', 403);
  if (t.role === 'coordinator' && (await q("SELECT 1 FROM members WHERE role='coordinator' AND left_at IS NULL")).length < 2) fail('Appoint another coordinator first', 409);
  return t;
}
async function leads(me, id) {
  if (!(await q('SELECT 1 FROM projects WHERE id=$1 AND leader_id=$2', [id, me.id])).length) fail('Only the team leader can do this', 403);
}
// Locks the component so two approvals cannot issue the same stock.
async function issue(requestId, by) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const { rows: [r] } = await c.query("SELECT * FROM requests WHERE id=$1 AND status='pending' FOR UPDATE", [requestId]);
    if (!r) fail('Request already handled', 409);
    const { rows: [s] } = await c.query('SELECT total-damaged AS usable FROM components WHERE id=$1 FOR UPDATE', [r.component_id]);
    const { rows: [u] } = await c.query("SELECT coalesce(sum(quantity),0)::int n FROM requests WHERE component_id=$1 AND status='issued'", [r.component_id]);
    if (r.quantity > s.usable - u.n) fail('Not enough stock available', 409);
    await c.query("UPDATE requests SET status='issued', decided_at=now(), decided_by=$2 WHERE id=$1", [r.id, by]);
    await c.query("UPDATE projects SET status='running' WHERE id=$1 AND status='new'", [r.project_id]);
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}
const addRequest = async (projectId, componentId, quantity) => {
  const [p] = await q("SELECT id,leader_id FROM projects WHERE id=$1 AND status<>'completed'", [projectId]);
  if (!p) fail('Pick an open project');
  return (await q('INSERT INTO requests (project_id,component_id,member_id,quantity) VALUES ($1,$2,$3,$4) RETURNING id', [p.id, componentId, p.leader_id, quantity]))[0];
};

// "2023-27" (or 2023-2027) ends on 31 May 2027.
function period(value) {
  const found = /^(\d{4})\s*-\s*(\d{2}|\d{4})$/.exec(String(value ?? '').trim());
  if (!found) return String(value ?? '').trim() ? fail('Write the timeline like 2023-27') : [null, null];
  const start = Number(found[1]), end = found[2].length === 2 ? Math.floor(start / 100) * 100 + Number(found[2]) : Number(found[2]);
  if (end <= start || end - start > 8) fail('Check the timeline years');
  return [`${start}-${String(end).slice(2)}`, `${end}-05-31`];
}
// Moves members whose timeline has ended to Alumni. One active coordinator is always kept.
export async function graduate() {
  const today = "(now() AT TIME ZONE 'Asia/Kolkata')::date";
  const gone = await q(`UPDATE members SET left_at=ends_on WHERE left_at IS NULL AND ends_on<${today} AND (role<>'coordinator' OR EXISTS
    (SELECT 1 FROM members c WHERE c.role='coordinator' AND c.left_at IS NULL AND (c.ends_on IS NULL OR c.ends_on>=${today}))) RETURNING id`);
  if (gone.length) await q('DELETE FROM sessions WHERE member_id=ANY($1)', [gone.map(g => g.id)]);
}
function details(d) {
    const link = String(d.link ?? '').trim();
    if (link && !/^https?:\/\//i.test(link)) fail('The link must start with http:// or https://');
    const parts = (Array.isArray(d.components) ? d.components : []).slice(0, 50).map(p => ({ name: text(p.name, 'Component name'), quantity: Number(p.quantity) }));
    if (parts.some(p => !Number.isInteger(p.quantity) || p.quantity < 1)) fail('Quantity must be 1 or more');
    return { link, parts };
}
async function insertMember(run, d) {
  const v = ['name', 'email', 'phone', 'year', 'course', 'specialization', 'residence'].map(k => text(d[k], k));
  v[1] = v[1].toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v[1])) fail('Invalid email');
  v[6] = v[6].toLowerCase().replace(/[ -]+/g, '_');
  const password = random(9);
  await run('INSERT INTO members (name,email,phone,year,course,specialization,residence,password_hash,timeline,ends_on) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [...v, hash(password), ...period(d.timeline)]);
  return password;
}
// All rows are saved, or none, and the message names the failing Excel row.
async function inTransaction(rows, each) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 500) fail('The file needs 1 to 500 rows');
  const c = await pool.connect();
  const run = async (sql, args) => (await c.query(sql, args)).rows;
  let n = 1;
  try {
    await c.query('BEGIN');
    const out = [];
    for (const row of rows) { n++; out.push(await each(run, row)); }
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK');
    const why = e.status ? e.message : e.code === '23505' ? 'that email already exists' : 'a value is not allowed';
    fail(`Row ${n}: ${why}. Nothing was imported.`);
  } finally { c.release(); }
}

// Emails the login details; the password is also shown to the admin in case the mail fails.
async function welcome(email, name, password) {
  const to = String(email).trim().toLowerCase();
  let status = 'Email is not set up, so share these details yourself.';
  if (mailReady) status = await sendCredentials(to, name, password).then(() => 'Login details were emailed to them.')
    .catch(e => { console.error('Mail failed:', e.message); return 'The email could not be sent, so share these details yourself.'; });
  return `Added ${to}. ${status} Temporary password: ${password}`;
}

// name: [roles allowed, handler]
export const actions = {
  setImage: [ANY, async (me, d) => {
    if (d.kind === 'project') {
      if (!STOCK.includes(me.role)) await leads(me, d.id);
      await q('UPDATE projects SET image_url=$2 WHERE id=$1', [d.id, await uploadImage(d.image, 'project-' + Number(d.id))]);
    } else {
      if (!ADMINS.includes(me.role) && Number(d.id) !== me.id) fail('You can only change your own photo', 403);
      await q('UPDATE members SET photo_url=$2 WHERE id=$1', [d.id, await uploadImage(d.image, 'member-' + Number(d.id))]);
    }
  }],
  decide: [ADMINS, async (me, d) => {
    const [a] = await q("SELECT * FROM applications WHERE id=$1 AND status='pending'", [d.id]);
    if (!a) fail('Application already handled', 409);
    const password = d.accept ? await insertMember(q, a) : null;
    await q('UPDATE applications SET status=$2 WHERE id=$1', [a.id, d.accept ? 'accepted' : 'rejected']);
    if (password) return welcome(a.email, a.name, password);
  }],
  addMember: [ADMINS, async (me, d) => welcome(d.email, d.name, await insertMember(q, d))],
  importMembers: [ADMINS, async (me, d) => {
    const added = await inTransaction(d.rows, async (run, row) => ({ name: row.name, email: row.email.toLowerCase(), password: await insertMember(run, row) }));
    // Sent one at a time after saving, without making the admin wait.
    if (mailReady) (async () => {
      for (const m of added) await sendCredentials(m.email, m.name, m.password).catch(e => console.error('Mail failed for', m.email, e.message));
    })();
    return added;
  }],
  importComponents: [STOCK, (me, d) => inTransaction(d.rows, async (run, row) => {
    const done = await run(`INSERT INTO components AS c (name,total,damaged) VALUES ($1,$2,$3) ON CONFLICT (name) DO UPDATE SET total=$2, damaged=$3
      WHERE $2::int-$3::int >= (SELECT coalesce(sum(quantity),0) FROM requests WHERE component_id=c.id AND status='issued') RETURNING 1`, [text(row.name, 'name'), text(row.total, 'total'), row.damaged || 0]);
    if (!done.length) fail('More units are issued than that would leave');
  })],
  setRole: [['coordinator', 'convener'], async (me, d) => {
    const t = await target(me, d.id);
    await q('UPDATE members SET role=$1 WHERE id=$2', [d.role, t.id]);
  }],
  removeMember: [ADMINS, async (me, d) => {
    const t = await target(me, d.id);
    if ((await q("SELECT 1 FROM requests WHERE member_id=$1 AND status='issued'", [t.id])).length) fail('This member still holds components', 409);
    if ((await q("SELECT 1 FROM projects WHERE leader_id=$1 AND status<>'completed'", [t.id])).length) fail('Change the leader of their open projects first', 409);
    await q('UPDATE members SET left_at=CURRENT_DATE, contribution=$1 WHERE id=$2', [d.contribution, t.id]);
    await q('DELETE FROM sessions WHERE member_id=$1', [t.id]);
  }],
  resetPassword: [ADMINS, async (me, d) => {
    const t = await target(me, d.id), password = random(9);
    await q('UPDATE members SET password_hash=$1, reset_hash=NULL WHERE id=$2', [hash(password), t.id]);
    await q('DELETE FROM sessions WHERE member_id=$1', [t.id]);
    return 'Temporary password (shown once): ' + password;
  }],
  changePassword: [ANY, async (me, d) => {
    const [m] = await q('SELECT password_hash FROM members WHERE id=$1', [me.id]);
    if (!matches(String(d.current), m.password_hash)) fail('Current password is wrong');
    if (String(d.password).length < 8) fail('Use at least 8 characters');
    await q('UPDATE members SET password_hash=$1, reset_hash=NULL WHERE id=$2', [hash(String(d.password)), me.id]);
    await q('DELETE FROM sessions WHERE member_id=$1 AND id<>$2', [me.id, me.sid]);
  }],
  addProject: [ANY, async (me, d) => {
    const title = text(d.title, 'Title');
    if (!['software', 'hardware'].includes(d.kind)) fail('Choose Software or Hardware');
    const { link, parts } = details(d);
    const url = d.image ? await uploadImage(d.image, 'project') : null;
    await q('WITH p AS (INSERT INTO projects (title,description,leader_id,kind,link,components_used,image_url) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id) INSERT INTO teams SELECT id,$3,true FROM p',
      [title, d.description || null, me.id, d.kind, link || null, JSON.stringify(parts), url]);
  }],
  // Only the fields that are sent are changed.
  editProject: [ANY, async (me, d) => {
    if (!STOCK.includes(me.role)) await leads(me, d.id);
    if (!['software', 'hardware'].includes(d.kind)) fail('Choose Software or Hardware');
    const { link, parts } = details(d);
    await q('UPDATE projects SET title=$2, kind=$3, description=$4, link=$5, components_used=$6 WHERE id=$1', [d.id, text(d.title, 'Title'), d.kind, d.description || null, link || null, JSON.stringify(parts)]);
    if (d.image) await q('UPDATE projects SET image_url=$2 WHERE id=$1', [d.id, await uploadImage(d.image, 'project-' + Number(d.id))]);
  }],
  updateProfile: [ANY, async (me, d) => {
    const [m] = await q('SELECT email,password_hash FROM members WHERE id=$1', [me.id]);
    const sets = [], args = [me.id];
    for (const key of ['name', 'email', 'phone', 'year', 'course', 'specialization', 'residence']) {
      if (!(key in d)) continue;
      let value = String(d[key] ?? '').trim();
      if (key === 'name' || key === 'email') value = text(value, key);
      if (key === 'email') {
        value = value.toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) fail('Invalid email');
        if (value !== m.email && !matches(String(d.current ?? ''), m.password_hash)) fail('Enter your current password to change the email');
        sets.push('reset_hash=NULL');
      }
      args.push(value || null);
      sets.push(`${key}=$${args.length}`);
    }
    if (!sets.length) fail('Nothing to update');
    await q(`UPDATE members SET ${sets.join()} WHERE id=$1`, args);
  }],
  // Temporary: records past members. They get no usable password.
  addAlumni: [ADMINS, async (me, d) => {
    if (process.env.ENABLE_ALUMNI_PORTAL !== 'true') fail('The alumni page is switched off', 403);
    const [timeline, ends] = period(text(d.timeline, 'Timeline'));
    if (new Date(ends) > new Date()) fail('This timeline has not ended. Add them as a member instead.');
    const email = text(d.email, 'Email').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Invalid email');
    if (!ROLES.includes(d.role)) fail('Choose the last position');
    const name = text(d.name, 'Name');
    if ((await q('SELECT 1 FROM members WHERE email=$1', [email])).length) fail('That email already exists', 409);
    const photo = d.image ? await uploadImage(d.image, 'alumni') : null;
    await q('INSERT INTO members (name,email,phone,course,specialization,role,contribution,photo_url,password_hash,timeline,ends_on,joined_at,left_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$11)',
      [name, email, d.phone || null, d.course || null, d.specialization || null, d.role, d.contribution || null, photo, hash(random(24)), timeline, ends, timeline.slice(0, 4) + '-08-01']);
  }],
  // Earlier roles from before the portal. The current role is recorded automatically.
  addRole: [['coordinator', 'convener'], async (me, d) => {
    const month = /^\d{4}-(0[1-9]|1[0-2])$/;
    if (!month.test(d.from) || !month.test(d.to) || d.to < d.from) fail('Choose a valid From and To month');
    if (!ROLES.includes(d.role)) fail('Choose a role');
    await q('INSERT INTO role_history (member_id,role,from_date,to_date) VALUES ($1,$2,$3,$4)', [d.id, d.role, d.from + '-01', d.to + '-01']);
  }],
  removeRole: [['coordinator', 'convener'], async (me, d) => { await q('DELETE FROM role_history WHERE id=$1 AND to_date IS NOT NULL', [d.id]); }],
  setTimeline: [ADMINS, async (me, d) => {
    const t = await target(me, d.id);
    await q('UPDATE members SET timeline=$2, ends_on=$3 WHERE id=$1', [t.id, ...period(d.timeline)]);
  }],
  setStatus: [STOCK, async (me, d) => { await q('UPDATE projects SET status=$1 WHERE id=$2', [d.status, d.id]); }],
  invite: [ANY, async (me, d) => {
    await leads(me, d.id);
    const added = await q('INSERT INTO teams (project_id,member_id) SELECT $1,id FROM members WHERE email=lower($2) AND left_at IS NULL ON CONFLICT DO NOTHING RETURNING 1', [d.id, d.email]);
    if (!added.length) fail('No such member, or already invited');
  }],
  join: [ANY, async (me, d) => { await q('UPDATE teams SET accepted=true WHERE project_id=$1 AND member_id=$2', [d.id, me.id]); }],
  // Admins may choose any member; a leader may only hand over to someone on the team.
  setLeader: [ANY, async (me, d) => {
    const admin = STOCK.includes(me.role);
    if (!admin) await leads(me, d.id);
    const [m] = await q('SELECT id FROM members WHERE id=$1 AND left_at IS NULL', [d.member_id]);
    if (!m) fail('Choose a member');
    if (admin) await q('INSERT INTO teams VALUES ($1,$2,true) ON CONFLICT (project_id,member_id) DO UPDATE SET accepted=true', [d.id, m.id]);
    else if (!(await q('SELECT 1 FROM teams WHERE project_id=$1 AND member_id=$2 AND accepted', [d.id, m.id])).length) fail('They must join the team first');
    await q('UPDATE projects SET leader_id=$2 WHERE id=$1', [d.id, m.id]);
  }],
  addComponent: [STOCK, async (me, d) => { await q('INSERT INTO components (name,total) VALUES ($1,$2)', [text(d.name, 'Name'), d.total]); }],
  // Send only the field being changed; the others keep their value.
  editComponent: [STOCK, async (me, d) => {
    const v = k => k in d ? text(d[k], k) : null;
    const done = await q(`UPDATE components SET name=coalesce($2,name), total=coalesce($3::int,total), damaged=coalesce($4::int,damaged) WHERE id=$1
      AND coalesce($3::int,total)-coalesce($4::int,damaged) >= (SELECT coalesce(sum(quantity),0) FROM requests WHERE component_id=$1 AND status='issued') RETURNING 1`, [d.id, v('name'), v('total'), v('damaged')]);
    if (!done.length) fail('More units are issued than that would leave');
  }],
  requestComponent: [ANY, async (me, d) => {
    if (!(await q('SELECT 1 FROM teams WHERE project_id=$1 AND member_id=$2 AND accepted', [d.project_id, me.id])).length) fail('You are not on that team', 403);
    const r = await addRequest(d.project_id, d.component_id, d.quantity);
    await q('UPDATE requests SET member_id=$1 WHERE id=$2', [me.id, r.id]);
  }],
  assign: [STOCK, async (me, d) => {
    const r = await addRequest(d.project_id, d.component_id, d.quantity);
    await issue(r.id, me.id).catch(async e => { await q('DELETE FROM requests WHERE id=$1', [r.id]); throw e; });
  }],
  approve: [STOCK, (me, d) => issue(d.id, me.id)],
  reject: [STOCK, async (me, d) => { await q("UPDATE requests SET status='rejected', decided_at=now(), decided_by=$2 WHERE id=$1 AND status='pending'", [d.id, me.id]); }],
  giveBack: [STOCK, async (me, d) => { await q("UPDATE requests SET status='returned' WHERE id=$1 AND status='issued'", [d.id]); }],
  publish: [STOCK, async (me, d) => { await q('INSERT INTO showcase (kind,title,summary) VALUES ($1,$2,$3)', [d.kind, text(d.title, 'Title'), clean(d.summary)]); }]
};

export async function stateFor(me) {
  const admin = ADMINS.includes(me.role);
  return {
    me: { ...me, ...(await q(`SELECT email,phone,year,course,specialization,residence,photo_url,joined_at,timeline,joining_year,graduation_year,${HISTORY} FROM members WHERE id=$1`, [me.id]))[0] },
    projects: await q(`SELECT p.id,p.title,p.description,p.status,p.image_url,p.kind,p.link,p.components_used,l.name leader,p.leader_id,(SELECT coalesce(json_agg(json_build_object('id',m.id,'name',m.name)),'[]') FROM teams x JOIN members m ON m.id=x.member_id WHERE x.project_id=p.id AND x.accepted AND m.left_at IS NULL) team,t.accepted,p.leader_id=$1 is_leader FROM projects p
      JOIN members l ON l.id=p.leader_id LEFT JOIN teams t ON t.project_id=p.id AND t.member_id=$1 ORDER BY p.id DESC`, [me.id]),
    components: await q(`SELECT c.id,c.name,c.total,c.damaged,c.total-c.damaged-coalesce(sum(r.quantity) FILTER (WHERE r.status='issued'),0)::int available
      FROM components c LEFT JOIN requests r ON r.component_id=c.id GROUP BY c.id ORDER BY c.name`),
    requests: await q(`SELECT r.id,m.name member,p.title project,c.name component,r.quantity,r.status,d.name decided_by,
      to_char(r.created_at AT TIME ZONE 'Asia/Kolkata','DD Mon YYYY') requested,to_char(r.decided_at AT TIME ZONE 'Asia/Kolkata','DD Mon YYYY') decided FROM requests r
      JOIN members m ON m.id=r.member_id JOIN projects p ON p.id=r.project_id JOIN components c ON c.id=r.component_id LEFT JOIN members d ON d.id=r.decided_by
      WHERE $2 OR r.member_id=$1 OR EXISTS (SELECT 1 FROM teams t WHERE t.project_id=r.project_id AND t.member_id=$1 AND t.accepted) ORDER BY r.id DESC`, [me.id, admin]),
    applications: admin ? await q("SELECT id,name,email,phone,year,course,specialization,residence,message FROM applications WHERE status='pending' ORDER BY id") : [],
    alumni: admin ? await q(`SELECT id,name,role,contribution,photo_url,${HISTORY} FROM members WHERE left_at IS NOT NULL ORDER BY name`) : [],
    members: admin ? await q(`SELECT id,name,email,phone,year,course,specialization,residence,role,photo_url,timeline,joining_year,graduation_year,${HISTORY} FROM members WHERE left_at IS NULL ORDER BY name`) : []
  };
}

const PAGE = 20;
export async function activityPage({ q: term = '', name = '', action = '', date = '', page = 1 }) {
  const where = `FROM activity a JOIN members m ON m.id=a.actor_id WHERE ($1='' OR strpos(lower(m.name||' '||a.action),lower($1))>0) AND ($2='' OR m.name=$2)
    AND ($3='' OR a.action=$3) AND ($4='' OR (a.at AT TIME ZONE 'Asia/Kolkata')::date=nullif($4,'')::date)`;
  const args = [term, name, action, date].map(String);
  return {
    total: (await q('SELECT count(*)::int n ' + where, args))[0].n,
    rows: await q(`SELECT a.id,to_char(a.at AT TIME ZONE 'Asia/Kolkata','DD Mon YYYY HH24:MI') at,m.name,a.action,a.details::text details ${where} ORDER BY a.id DESC LIMIT ${PAGE} OFFSET $5`, [...args, (Math.max(1, parseInt(page) || 1) - 1) * PAGE]),
    names: (await q('SELECT DISTINCT m.name FROM activity a JOIN members m ON m.id=a.actor_id ORDER BY 1')).map(r => r.name),
    actions: (await q('SELECT DISTINCT action FROM activity ORDER BY 1')).map(r => r.action)
  };
}
