/** Sample navigation for live demos, with stable IDs so pre-rendered and browser output match. */
import { projectFromTemplate } from '../model/templates';
import type { NavItem, Project } from '../model/types';

const cache = new Map<string, Project>();

export function demoProject(templateId: string): Project {
  let project = cache.get(templateId);
  if (!project) {
    project = projectFromTemplate(templateId);
    const number = (items: NavItem[], path: string) =>
      items.forEach((item, i) => {
        item.id = `${templateId}-${path}${i}`;
        number(item.children, `${path}${i}-`);
      });
    number(project.tree, '');
    cache.set(templateId, project);
  }
  return project;
}
