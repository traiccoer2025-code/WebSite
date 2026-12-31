// The browser calls /api on this site; Next passes it to the backend, so login cookies stay same-origin.
const backend = process.env.BACKEND_URL || 'http://localhost:5000';
export default { rewrites: async () => [{ source: '/api/:path*', destination: backend + '/api/:path*' }] };
