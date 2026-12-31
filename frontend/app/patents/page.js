import { site } from '@/content/site';
import { getPublic } from '../lib';

export const dynamic = 'force-dynamic';

export default async function Patents({ searchParams }) {
  const term = ((await searchParams).q ?? '').toString();
  const { showcase } = await getPublic();
  const rows = showcase.filter(s => s.kind === 'patent' && (s.title + ' ' + s.summary.replace(/<[^>]*>/g, ' ')).toLowerCase().includes(term.toLowerCase()));
  return <>
    <h1>{site.headings.patents}</h1>
    <form className="finder"><input type="search" name="q" defaultValue={term} placeholder="Search patents" aria-label="Search patents" /><button>Search</button></form>
    {/* The backend sanitises this formatted text. */}
    {rows.length ? rows.map((r, i) => <article className="rich" key={i}><h3>{r.title}</h3><div dangerouslySetInnerHTML={{ __html: r.summary }} /></article>) : <p className="muted">No patents found.</p>}
  </>;
}
