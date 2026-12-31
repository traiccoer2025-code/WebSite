import './globals.css';
import { design } from '@/content/design';
import Brand from './components/Brand';
import BackButton from './components/BackButton';
import ThemeToggle from './components/ThemeToggle';
import ScrollEffects from './components/ScrollEffects';
import Socials from './components/Socials';
import Link from 'next/link';
import { site } from '@/content/site';
export const metadata = { title: site.pageTitle };
// Menu links to empty sections are left out on every page.
async function visibleNav() {
  try {
    const res = await fetch((process.env.BACKEND_URL || 'http://localhost:5000') + '/api/public', { cache: 'no-store' });
    const { projects, showcase, people } = await res.json();
    const has = { '/#projects': projects.length, '/#honours': showcase.length, '/#people': people.some(p => !p.left_at), '/#alumni': people.some(p => p.left_at) };
    const pages = { '/#projects': '/projects', '/#people': '/people', '/#alumni': '/alumni' };
    return site.nav.filter(n => !(n.href in has) || has[n.href]).map(n => ({ ...n, href: pages[n.href] ?? n.href }));
  } catch {
    return site.nav.filter(n => n.href === '/#contact');
  }
}

export default async function Layout({ children }) {
  const nav = await visibleNav();
  return <html lang="en" data-theme="dark" suppressHydrationWarning>
    {/* Applies a saved light choice before the page is drawn. */}
    <head><script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('theme')==='light')document.documentElement.dataset.theme='light'}catch(e){}" }} /></head>
    <body id="top">
    <header className="bar"><Brand /><nav>
      {nav.map(n => <Link key={n.href} href={n.href}>{n.label}</Link>)}
      <Link href="/portal" className="cta">Member login</Link><ThemeToggle /></nav></header>
    <main><BackButton />{children}</main>
    <footer id="contact">
      <div className="columns">
        <div><h4>About TRAIC</h4><p>{design.about}</p></div>
        <div><h4>Explore</h4>{nav.filter(n => n.href !== '/#contact').map(n => <Link key={n.href} href={n.href}>{n.label}</Link>)}</div>
        <div><h4>Community</h4><Link href="/apply" className="join-link">Join TRAIC</Link><Link href="/portal">Member login</Link></div>
        <div><h4>Social media</h4><Socials /></div>
        <div><h4>Contact</h4><p>{design.address}</p>{process.env.CONTACT_EMAIL && <a href={`mailto:${process.env.CONTACT_EMAIL}`}>{process.env.CONTACT_EMAIL}</a>}</div>
      </div>
      <div className="base"><span>{site.footer}</span><span>Created by <a href="mailto:omprakashshekhar2@gmail.com">Om Prakash</a></span><a href="#top">Back to top ↑</a></div>
    </footer>
    <ScrollEffects />
  </body></html>;
}
