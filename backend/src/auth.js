// Short-lived JWT for each request, plus a rotating refresh token stored (hashed) in the sessions table.
import jwt from 'jsonwebtoken';
import { q } from './db.js';
import { random, sha } from './password.js';
import { fail } from './actions.js';

const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) throw new Error('Set JWT_SECRET (32+ random characters) in backend/.env');
const base = { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/' };
const cookie = (req, name) => new RegExp('(?:^|;\\s*)' + name + '=([^;]+)').exec(req.headers.cookie || '')?.[1];

function setCookies(res, memberId, sid, refresh, expires) {
  const access = jwt.sign({ sid }, SECRET, { algorithm: 'HS256', expiresIn: '15m', subject: String(memberId), issuer: 'traic' });
  res.cookie('access', access, { ...base, maxAge: 900000 });
  res.cookie('refresh', refresh, { ...base, expires });
}
export async function startSession(res, memberId) {
  const refresh = random(32);
  const [s] = await q("INSERT INTO sessions (token_hash,member_id,expires_at) VALUES ($1,$2,now()+interval '7 days') RETURNING id,expires_at", [sha(refresh), memberId]);
  setCookies(res, memberId, s.id, refresh, s.expires_at);
}
export async function refreshSession(req, res) {
  const refresh = random(32);
  const [s] = await q(`UPDATE sessions s SET token_hash=$2 FROM members m WHERE s.token_hash=$1 AND s.expires_at>now() AND m.id=s.member_id AND m.left_at IS NULL
    RETURNING s.id,s.member_id,s.expires_at`, [sha(cookie(req, 'refresh') || ''), sha(refresh)]);
  if (!s) fail('Please log in', 401);
  setCookies(res, s.member_id, s.id, refresh, s.expires_at);
}
// The database check means removal, password reset and logout take effect immediately.
export async function current(req) {
  let claims;
  try { claims = jwt.verify(cookie(req, 'access'), SECRET, { algorithms: ['HS256'], issuer: 'traic' }); }
  catch { fail('Please log in', 401); }
  const [me] = await q('SELECT m.id,m.name,m.role,s.id sid FROM sessions s JOIN members m ON m.id=s.member_id WHERE s.id=$1 AND m.id=$2 AND s.expires_at>now() AND m.left_at IS NULL', [claims.sid, claims.sub]);
  return me || fail('Please log in', 401);
}
export async function endSession(req, res) {
  await q('DELETE FROM sessions WHERE token_hash=$1', [sha(cookie(req, 'refresh') || '')]);
  res.clearCookie('access', base).clearCookie('refresh', base);
}
