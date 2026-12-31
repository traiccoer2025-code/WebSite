// Server component: the links come from frontend/.env.local
export default function Socials() {
  const links = [['Instagram', process.env.INSTAGRAM_URL || process.env.INSTAGRAM_LINK], ['LinkedIn', process.env.LINKEDIN_URL || process.env.LINKEDIN_LINK], ['GitHub', process.env.GITHUB_URL || process.env.GITHUB_LINK]];
  return <>{links.map(([name, value]) => [name, value?.trim()]).map(([name, url]) => url
    ? <a key={name} href={/^https?:\/\//i.test(url) ? url : 'https://' + url} target="_blank" rel="noopener noreferrer">{name}</a>
    : <span key={name}>{name}</span>)}</>;
}
