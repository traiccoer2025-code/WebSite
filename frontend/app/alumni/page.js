import { site } from '@/content/site';
import PeopleList from '../people/PeopleList';
import { getPublic } from '../lib';

export const dynamic = 'force-dynamic';

export default async function Alumni() {
  const { people, projects } = await getPublic();
  return <><h1>{site.headings.alumni}</h1><PeopleList kind="alumni" people={people.filter(p => p.left_at)} projects={projects} /></>;
}
