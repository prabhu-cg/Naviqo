import { createItem } from '../model/factory';
import { projectFromTemplate } from '../model/templates';
import type { NavItem, Project } from '../model/types';

/** A project exactly as V1.0 wrote it: schema 1 and none of the V1.1 layout fields. */
export function v1Project(template = 'saas'): Record<string, unknown> {
  const project = structuredClone(projectFromTemplate(template)) as unknown as Record<string, any>;
  project.schemaVersion = 1;
  for (const layout of [project.layout, ...project.variations.map((v: any) => v.layout)]) {
    delete layout.iconPlacement;
    delete layout.breakpoints;
    delete layout.mega;
  }
  return project;
}

/** A wide, deep tree: `top` primary items, each with `groups` groups of `links` links. */
export function bigTree(top: number, groups: number, links: number): NavItem[] {
  return Array.from({ length: top }, (_, t) =>
    createItem({
      label: `Section ${t}`, behaviour: 'dropdown', linkType: 'none',
      children: Array.from({ length: groups }, (_, g) =>
        createItem({
          label: `Group ${t}.${g}`, isGroupHeading: true, url: '/x', description: 'Group',
          children: Array.from({ length: links }, (_, l) => createItem({ label: `Link ${t}.${g}.${l}`, url: `/s/${t}/${g}/${l}` })),
        })),
    }));
}

export function chain(depth: number): NavItem[] {
  let node = createItem({ label: `L${depth}`, url: '/leaf' });
  for (let d = depth - 1; d >= 1; d--) node = createItem({ label: `L${d}`, behaviour: 'dropdown', children: [node] });
  return [node];
}

export const withTree = (project: Project, tree: NavItem[]): Project => ({ ...project, tree });
