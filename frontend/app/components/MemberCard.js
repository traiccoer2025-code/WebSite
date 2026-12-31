export default function MemberCard({ person: p }) {
  return <article className="member">
    {p.photo_url ? <img src={p.photo_url + '?tr=w-240,h-240'} alt={p.name} loading="lazy" /> : <div className="initial" aria-hidden="true">{p.name[0]}</div>}
    <h3>{p.name}</h3>
    <p className={'level ' + p.role}>{p.role.replace('_', '-')}</p>
    <p>{[p.course, p.specialization].filter(Boolean).join(' · ')}</p>
    {p.timeline && <small>{p.timeline}</small>}
  </article>;
}
