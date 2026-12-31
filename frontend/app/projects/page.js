import { site } from '@/content/site';
import { getPublic } from '../lib';
import List from './List';

export const dynamic = 'force-dynamic';

export default async function Projects() {
  const { projects } = await getPublic();
  return <><h1>{site.headings.projects}</h1><List projects={projects} /></>;
}
