export default function ProjectDetail({ project: p }) {
  return <>
    {p.image_url && <img src={p.image_url + '?tr=w-960'} alt={p.title} />}
    <h2>{p.title}</h2>
    {p.kind && <p className="level">{p.kind}</p>}
    {p.description && <p>{p.description}</p>}
    {p.team?.length > 0 && <><h3>Team</h3><ul>{p.team.map((m, i) => <li key={i} className={m.leader ? 'leader' : ''}>{m.name}{m.leader && <small> Team leader</small>}</li>)}</ul></>}
    {p.link && <p><a href={p.link} target="_blank" rel="noopener noreferrer">View project</a></p>}
  </>;
}
