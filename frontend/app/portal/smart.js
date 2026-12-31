// Matches loosely named columns and tidies the values. No browser code, so it is easy to test.
export const FIELDS = ['name', 'email', 'phone', 'year', 'course', 'specialization', 'timeline', 'residence'];
// Words to look for in a heading. Fields are matched in this order, so "timeline" is taken before "year".
const WORDS = {
  email: ['email', 'mail'], phone: ['phone', 'mobile', 'contact', 'whatsapp'], timeline: ['timeline', 'batch', 'session', 'duration'],
  specialization: ['speciali', 'branch', 'stream'], course: ['course', 'program', 'degree'],
  residence: ['residence', 'hostel', 'dayscholar', 'studenttype', 'accommodation'], year: ['year'], name: ['name']
};
const plain = s => String(s ?? '').toLowerCase().replace(/[^a-z]/g, '');

export function guessMapping(headers) {
  const map = {}, used = new Set();
  for (const [field, words] of Object.entries(WORDS)) {
    let i = headers.findIndex((h, n) => !used.has(n) && plain(h) === field);
    if (i < 0) i = headers.findIndex((h, n) => !used.has(n) && words.some(w => plain(h).includes(w)) && !(field === 'name' && /father|mother|team|user|parent/i.test(h)));
    map[field] = i;
    if (i >= 0) used.add(i);
  }
  return map;
}

const COURSES = [['mtech', 'M.Tech'], ['btech', 'B.Tech'], ['bca', 'BCA'], ['mca', 'MCA'], ['bba', 'BBA'], ['mba', 'MBA'], ['bsc', 'B.Sc'], ['diploma', 'Diploma']];
function specialization(value) {
  const key = plain(value);
  if (!key || ['na', 'none', 'nil'].includes(key)) return '';
  if (['aiml', 'aiandml', 'aimachinelearning'].includes(key)) return 'AI&ML';
  if (['cse', 'csecore', 'cs', 'computerscience'].includes(key)) return 'CSE';
  if (key === 'datascience' || key === 'ds') return 'Data Science';
  return value.length <= 4 ? value.toUpperCase() : value;
}

export function clean(raw) {
  const v = Object.fromEntries(FIELDS.map(f => [f, String(raw[f] ?? '').trim().replace(/\s+/g, ' ')]));
  if (v.name && (v.name === v.name.toLowerCase() || v.name === v.name.toUpperCase())) v.name = v.name.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  v.email = v.email.toLowerCase().replace(/\s/g, '');
  v.phone = v.phone.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  v.year = v.year.match(/[1-6]/)?.[0] ?? { i: '1', ii: '2', iii: '3', iv: '4' }[plain(v.year.split(' ')[0])] ?? v.year;
  // "Btech - AIML" holds both the course and the specialization.
  const course = COURSES.find(([key]) => plain(v.course).startsWith(key));
  let extra = '';
  if (course) { extra = v.course.replace(/^[\s.\-]*[bm][\s.\-]*(tech|sc|ca|ba)\b[\s.\-:(]*|^diploma[\s\-:(]*/i, '').replace(/\)$/, ''); v.course = course[1]; }
  v.specialization = specialization(v.specialization) || specialization(extra);
  const years = /^(\d{4}|\d{2})\s*(?:-|–|to)\s*(\d{4}|\d{2})$/i.exec(v.timeline);
  if (years) { const start = years[1].length === 2 ? '20' + years[1] : years[1]; v.timeline = `${start}-${years[2].slice(-2)}`; }
  if (/host/i.test(v.residence)) v.residence = 'Hosteller';
  else if (/day/i.test(v.residence)) v.residence = 'Day scholar';
  return v;
}

export function problems(v) {
  const out = {};
  for (const f of FIELDS) if (!v[f] && f !== 'timeline') out[f] = 'Missing';
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) out.email = 'Not a valid email';
  else if (/@(gamil|gmial|gmai|gmal)\.|\.(con|cmo)$/.test(v.email)) out.email = 'Check the spelling';
  if (v.phone && v.phone.length !== 10) out.phone = 'Needs 10 digits';
  if (v.year && !/^[1-6]$/.test(v.year)) out.year = 'Use 1 to 6';
  if (v.residence && !['Hosteller', 'Day scholar'].includes(v.residence)) out.residence = 'Hosteller or Day scholar';
  const t = /^(\d{4})-(\d{2})$/.exec(v.timeline);
  const span = t ? (Number(t[2]) - Number(t[1]) % 100 + 100) % 100 : 0;
  if (v.timeline && (!t || span < 1 || span > 8)) out.timeline = 'Write like 2023-27';
  return out;
}
