import { existsSync } from 'node:fs';
import path from 'node:path';
import Link from 'next/link';
import { site } from '@/content/site';
import ProjectCards from './components/ProjectCards';
import PersonCards from './components/PersonCards';
import CountUp from './components/CountUp';
import { design } from '@/content/design';

export const dynamic = 'force-dynamic';
const month = d => new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
const roleName = r => r.replace('_', '-');
const Photo = ({ url, alt }) => url ? <img className="photo" src={url + '?tr=w-480,h-360'} alt={alt} loading="lazy" /> : null;

// Uses the first of these files that really exists in frontend/public.
const findImage = () => [site.ambitionImage, '/slides/ambition.png', '/slide/ambition.png'].find(src => src && existsSync(path.join(process.cwd(), 'public', src)));

export default async function Home() {
  const art = findImage();
  const res = await fetch((process.env.BACKEND_URL || 'http://localhost:5000') + '/api/public', { cache: 'no-store' });
  if (!res.ok) throw new Error('The backend is not responding');
  const { projects, showcase, people } = await res.json();
  const active = people.filter(p => !p.left_at), alumni = people.filter(p => p.left_at);
  const leads = ['coordinator', 'co_coordinator'].flatMap(role => active.filter(p => p.role === role));
  const t = site.stats;
  const stats = [[active.length, t.members], [projects.length, t.projects], [showcase.filter(s => s.kind === 'patent').length, t.patents], [alumni.length, t.alumni]].filter(([n]) => n > 0);
  const honours = [['work', site.headings.work], ['patent', site.headings.patents]].map(([kind, title]) => [title, showcase.filter(s => s.kind === kind)]).filter(([, rows]) => rows.length);

  return <>
    <section className="hero">
      <p className="pill">{site.hero.eyebrow}</p>
      <h1>{site.hero.title} <span>{site.hero.highlight}</span></h1>
      <p className="intro">{site.hero.text}</p>
      <p className="buttons"><Link className="cta" href="/apply">{site.hero.apply} →</Link>{projects.length > 0 && <Link className="ghost" href="#projects">{site.hero.projects}</Link>}</p>
      <ul className="tags">{site.hero.tags?.map(tag => <li key={tag}>{tag}</li>)}</ul>
    </section>

    {stats.length > 0 && <dl className="stats">{stats.map(([n, label]) => <div key={label}><dt>{label}</dt><dd><CountUp to={n} /></dd></div>)}</dl>}

    <section className="reveal">
      <p className="eyebrow">{design.eyebrows.ambition}</p><h2>{site.ambition.title}</h2>
      <p className="lead">{site.ambition.text}</p>
      <div className="bento">{site.disciplines.map((d, i) => <article key={d.title}>{i === 0 && art && <div className="art" role="img" aria-label={d.title} style={{ backgroundImage: `url(${art})` }} />}<span className="number">{String(i + 1).padStart(2, '0')}</span><h3>{d.title}</h3><p>{d.text}</p>
        <ul className="tags">{(d.tags ?? design.chips[i] ?? []).map(c => <li key={c}>{c}</li>)}</ul></article>)}</div>
    </section>

    {projects.length > 0 && <section className="reveal" id="projects"><p className="eyebrow">{design.eyebrows.projects}</p><h2>{site.headings.projects}</h2>
      <ProjectCards projects={projects.slice(0, 3)} />
      <p className="all"><Link className="ghost" href="/projects">View all projects ({projects.length}) →</Link></p></section>}

    {honours.length > 0 && <section className="reveal" id="honours"><p className="eyebrow">{design.eyebrows.honours}</p>{honours.map(([title, rows]) => <div key={title}><h2>{title}</h2>
      {/* The backend sanitises this formatted text. */}
      {rows.slice(0, 3).map((r, i) => <article className="rich" key={i}><h3>{r.title}</h3><div dangerouslySetInnerHTML={{ __html: r.summary }} /></article>)}</div>)}
      {showcase.some(s => s.kind === 'patent') && <p className="all"><Link className="ghost" href="/patents">View all patents →</Link></p>}</section>}

    {active.length > 0 && <section className="reveal" id="people"><p className="eyebrow">{design.eyebrows.people}</p><h2>{site.headings.people}</h2>
      <PersonCards row people={leads} projects={projects} />
      <p className="all"><Link className="ghost" href="/people">View all members ({active.length}) →</Link></p></section>}

    {alumni.length > 0 && <section className="reveal" id="alumni"><p className="eyebrow">{design.eyebrows.alumni}</p><h2>{site.headings.alumni}</h2>
      <PersonCards row people={alumni} projects={projects} />
      <p className="all"><Link className="ghost" href="/alumni">View all alumni ({alumni.length}) →</Link></p></section>}
  </>;
}
