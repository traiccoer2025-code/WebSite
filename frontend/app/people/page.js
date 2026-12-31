import { site } from '@/content/site';
import PeopleList from './PeopleList';

export const dynamic = 'force-dynamic';
const ORDER = ['coordinator', 'co_coordinator', 'convener', 'member'];

export default async function People() {
  const res = await fetch((process.env.BACKEND_URL || 'http://localhost:5000') + '/api/public', { cache: 'no-store' });
  if (!res.ok) throw new Error('The backend is not responding');
  const { people, projects } = await res.json();
  const active = people.filter(p => !p.left_at).sort((a, b) => ORDER.indexOf(a.role) - ORDER.indexOf(b.role));
  return <><h1>{site.headings.people}</h1><PeopleList people={active} projects={projects} /></>;
}
