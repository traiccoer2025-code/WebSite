const send = (action, data) => fetch('/api/' + action, data && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
let refreshing;
export const call = async (action, data) => {
  let res = await send(action, data);
  // The access token lasts 15 minutes: renew it once and repeat the request.
  if (res.status === 401 && action !== 'login') {
    refreshing ??= send('refresh', {}).finally(() => { refreshing = null; });
    await refreshing;
    res = await send(action, data);
  }
  // An HTML reply means the backend does not have this route, or is not running.
  const out = await res.json().catch(() => { throw new Error('The backend is out of date or not running. Stop every backend window, then run npm run dev in the backend folder.'); });
  if (!res.ok) throw Object.assign(new Error(out.error), { status: res.status });
  return out;
};
