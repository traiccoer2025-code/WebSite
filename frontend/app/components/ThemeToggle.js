'use client';

// The knob position and icons follow data-theme in CSS, so there is no flicker on load.
export default function ThemeToggle() {
  function toggle() {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
  }
  return <button className="theme" onClick={toggle} aria-label="Switch between light and dark theme">
    <span className="knob" /><span className="sun" aria-hidden="true">☀</span><span className="moon" aria-hidden="true">☾</span></button>;
}
