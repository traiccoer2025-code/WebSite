const month = d => new Date(d).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });

export default function RoleHistory({ history, onRemove }) {
  if (!history?.length) return null;
  return <ol className="history">{history.map((h, i) => <li key={h.id ?? i}>
    <strong>{h.role.replace('_', '-')}</strong> <small>{month(h.from)} to {h.to ? month(h.to) : 'present'}</small>
    {onRemove && h.to && <button onClick={() => onRemove(h.id)}>Remove</button>}</li>)}</ol>;
}
