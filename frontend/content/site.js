// All public website text lives here. Edit and save; no other file needs to change.
export const site = {
  brand: 'TRAIC',
  pageTitle: 'TRAIC | The Robotics and Innovation Club, COER University',
  // Header logos, shown one after another. Files live in frontend/public.
  // Set hideName when the logo image already contains the name.
  brands: [
    { name: 'TRAIC', logo: '/logo.webp' },
    { name: 'COER University', logo: '/coer-logo.webp', hideName: true }
  ],
  // Picture on the first card under "Our ambition".
  ambitionImage: '/slides/ambition.png',
  nav: [{ label: 'Projects', href: '/#projects' }, { label: 'Honours', href: '/#honours' }, { label: 'People', href: '/#people' }, { label: 'Alumni', href: '/#alumni' }, { label: 'Contact', href: '/#contact' }],
  hero: { eyebrow: 'The Robotics and Innovation Club, COER University', title: 'We turn classroom ideas into', highlight: 'working machines.', tags: ['Robotics', 'AI', 'IoT', 'Research'], text: 'A student club for robotics, artificial intelligence, research and engineering, built around hands-on projects.', apply: 'Apply to join', projects: 'See our projects' },
  slides: [
    { image: '/slides/ambition.png', caption: 'Our ambition' },
    { image: '/slides/work.png', caption: 'Our work' },
    { image: '/slides/patent.png', caption: 'Patents' }
  ],
  stats: { members: 'Active members', projects: 'Projects', patents: 'Patents', alumni: 'Alumni' },
  ambition: { title: 'Our ambition', text: 'To bridge academic knowledge and real-world technology, so every member leaves having built something that works.' },
  disciplines: [
    { title: 'Robotics', text: 'Design, build and test machines, then take them to competitions.' },
    { title: 'Artificial intelligence', text: 'Give projects the ability to see, decide and respond.' },
    { title: 'Research', text: 'Turn open problems into experiments, papers and patents.' },
    { title: 'Engineering', text: 'Learn by doing, through workshops and hackathons.' }
  ],
  headings: { projects: 'Projects', work: 'Best work', patents: 'Patents', people: 'People', alumni: 'Alumni' },
  empty: { projects: 'Projects will appear here once they are running.', work: 'No work published yet.', patents: 'No patents published yet.', people: 'No members listed yet.', alumni: 'No alumni yet.' },
  contact: { title: 'Join TRAIC', text: 'Apply online, or write to us at' },
  apply: { title: 'Apply for membership', popupTitle: 'Application sent', done: 'Thank you for applying. A coordinator will contact you.' },
  
  footer: 'TRAIC, COER University, Roorkee. Honor, Honesty, Sacrifice.'
};
