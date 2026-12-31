'use client';
import { usePathname, useRouter } from 'next/navigation';

export default function BackButton() {
  const path = usePathname(), router = useRouter();
  if (path === '/') return null;
  // A page opened directly has no history, so go to the home page.
  return <button className="back" onClick={() => window.history.length > 1 ? router.back() : router.push('/')}>← Back</button>;
}
