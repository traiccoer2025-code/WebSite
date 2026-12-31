export async function getPublic() {
  const res = await fetch((process.env.BACKEND_URL || 'http://localhost:5000') + '/api/public', { cache: 'no-store' });
  if (!res.ok) throw new Error('The backend is not responding');
  return res.json();
}
