import express from 'express';
import { q } from './src/db.js';
import { hash, matches, random } from './src/password.js';
import { sendPassword, mailReady } from './src/mail.js';
import { HISTORY } from './src/history.js';
import { clean } from './src/content.js';
import { startSession, refreshSession, current, endSession } from './src/auth.js';
import { actions, stateFor, activityPage, graduate, fail, ADMINS } from './src/actions.js';

const app = express();
app.disable('x-powered-by');

// Other websites allowed to call this API from a browser, comma separated in .env.
const allowed = new Set((process.env.CORS_ORIGINS || '').split(',').map(o => o.trim().replace(/\/+$/, '')).filter(Boolean));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  res.vary('Origin');
  if (allowed.has(origin)) {
    res.set({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' });
    if (req.method === 'OPTIONS') return res.set({ 'Access-Control-Allow-Methods': 'GET,POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' }).sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: '5mb' }));
const mailed = new Map();
const attempts = new Map();
app.get('/api/public', async (req, res) => res.json({
  projects: await q(`SELECT p.id,p.title,p.description,p.image_url,p.kind,p.link,
    (SELECT coalesce(json_agg(json_build_object('id',m.id,'name',m.name,'leader',m.id=p.leader_id) ORDER BY m.id<>p.leader_id, m.name),'[]')
      FROM teams t JOIN members m ON m.id=t.member_id WHERE t.project_id=p.id AND t.accepted) team
    FROM projects p WHERE p.status='completed' ORDER BY p.id DESC`),
  showcase: (await q('SELECT kind,title,summary FROM showcase ORDER BY id DESC')).map(s => ({ ...s, summary: clean(s.summary) })),
  people: await q(`SELECT id,joining_year,graduation_year,name,role,course,specialization,timeline,year,joined_at,left_at,contribution,photo_url,${HISTORY} FROM members ORDER BY name`)
}));
app.get('/api/activity', async (req, res) => {
  if ((await current(req)).role !== 'coordinator') fail('Your role cannot do this', 403);
  res.json(await activityPage(req.query));
});
app.get('/api/state', async (req, res) => res.json(await stateFor(await current(req))));

// Requiring JSON stops other websites from submitting forms to these routes.
app.post('/api/:action', async (req, res) => {
  if (!req.is('application/json')) fail('JSON required', 415);
  const { action } = req.params, data = req.body;
  if (action === 'apply') {
    if (data.website) return res.json({}); // hidden field that only bots fill in
    const [{ n }] = await q("SELECT count(*)::int n FROM applications WHERE created_at>now()-interval '1 hour'");
    if (n >= 30) fail('Too many applications right now. Try again later.', 429);
    const v = ['name', 'email', 'phone', 'year', 'course', 'specialization', 'residence'].map(k => String(data[k] ?? '').trim().slice(0, 100) || fail(k + ' is required'));
    v[1] = v[1].toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v[1])) fail('Enter a valid email');
    await q('INSERT INTO applications (name,email,phone,year,course,specialization,residence,message) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING', [...v, String(data.message ?? '').slice(0, 1000)]);
    return res.json({});
  }
  if (action === 'forgot') {
    if (!mailReady) fail('Email is not set up. Ask your coordinator to reset your password.', 503);
    const email = String(data.email || '').trim().toLowerCase();
    if (Date.now() - (mailed.get(email) || 0) > 900000) {
      mailed.set(email, Date.now());
      const password = random(9);
      // The old password keeps working, so nobody can lock another member out.
      const [m] = await q("UPDATE members SET reset_hash=$2, reset_expires=now()+interval '30 minutes' WHERE email=$1 AND left_at IS NULL RETURNING id", [email, hash(password)]);
      if (m) { attempts.delete(email); sendPassword(email, password).catch(e => { mailed.delete(email); console.error('Mail failed:', e.message); }); }
    }
    return res.json({ message: 'If that email belongs to a member, a new password has been sent to it.' });
  }
  if (action === 'login') {
    const email = String(data.email || '').trim().toLowerCase();
    const a = attempts.get(email), recent = a && Date.now() - a.at < 900000;
    if (recent && a.n >= 5) fail('Too many attempts. Try again in 15 minutes.', 429);
    const [m] = await q('SELECT id,password_hash,CASE WHEN reset_expires>now() THEN reset_hash END reset_hash FROM members WHERE email=$1 AND left_at IS NULL', [email]);
    const given = String(data.password || '');
    const temporary = !!m?.reset_hash && matches(given, m.reset_hash);
    if (!m || (!temporary && !matches(given, m.password_hash))) {
      attempts.set(email, { n: recent ? a.n + 1 : 1, at: Date.now() });
      fail('Wrong email or password', 401);
    }
    attempts.delete(email);
    if (temporary) await q('DELETE FROM sessions WHERE member_id=$1', [m.id]);
    await q('UPDATE members SET password_hash=$2, reset_hash=NULL WHERE id=$1', [m.id, temporary ? m.reset_hash : m.password_hash]);
    await startSession(res, m.id);
    return res.json({});
  }
  if (action === 'refresh') {
    await refreshSession(req, res);
    return res.json({});
  }
  if (action === 'logout') {
    await endSession(req, res);
    return res.json({});
  }
  const me = await current(req);
  const [roles, run] = Object.hasOwn(actions, action) ? actions[action] : fail('Unknown action', 404);
  if (!roles.includes(me.role)) fail('Your role cannot do this', 403);
  const message = await run(me, data);
  await graduate();
  if (ADMINS.includes(me.role)) {
    const { password, current: old, image, ...details } = data;
    await q('INSERT INTO activity (actor_id,action,details) VALUES ($1,$2,$3)', [me.id, action, details]);
  }
  res.json({ message });
});

app.use((e, req, res, next) => {
  const known = { 23505: 'That already exists', 23514: 'Value not allowed', '22P02': 'Invalid value' };
  const status = e.status || (known[e.code] ? 400 : 500);
  if (status === 500) console.error(e);
  res.status(status).json({ error: e.status ? e.message : known[e.code] || 'Something went wrong' });
});
const runGraduation = () => graduate().catch(e => console.error('Alumni update failed:', e.message));
runGraduation();
setInterval(runGraduation, 3600000);
const PORT = process.env.PORT || 5000;
app.listen(PORT, error => {
  if (error) throw error;
  console.log(`Server is running at http://localhost:${PORT}`);
});
