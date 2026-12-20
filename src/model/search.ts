import { flatten } from './tree';
import type { Project } from './types';

const haystack = (p: Project) =>
  [p.name, p.description, ...p.tags, ...flatten(p.tree).map((f) => f.item.label)].join('\n').toLowerCase();

/** Projects whose name, description, tags or item labels contain every word of the query. */
export function searchProjects(projects: Project[], query: string): Project[] {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return projects;
  return projects.filter((p) => {
    const text = haystack(p);
    return terms.every((t) => text.includes(t));
  });
}

/** The list shown on the dashboard: archived projects are hidden unless asked for, newest first. */
export function visibleProjects(projects: Project[], options: { query: string; archived: boolean }): Project[] {
  return searchProjects(projects.filter((p) => p.archived === options.archived), options.query)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export const allTags = (projects: Project[]): string[] => [...new Set(projects.flatMap((p) => p.tags))].sort((a, b) => a.localeCompare(b));
