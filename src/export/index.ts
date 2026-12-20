import type { Project } from '../model/types';
import { flatten } from '../model/tree';
import { generateHtml } from './html';
import { collectIcons } from './icons';
import { generateJson } from './json';
import { buildModel, slug } from './model';
import { generateReact, IMAGE_BASE_REACT } from './react';
import type { ExportFile, ExportIssue, ExportOptions, ExportResult } from './types';
import { validateExport } from './validate';

export * from './types';
export { createZip } from './zip';
import { createZip } from './zip';

/** Everything the chosen options produce, validated. Pure and synchronous apart from the caller loading this module lazily. */
export function generateExport(project: Project, options: ExportOptions): ExportResult {
  const folder = `${slug(project.name)}-navigation-${options.format}`;
  const issues: ExportIssue[] = [];
  if (!options.desktop && !options.mobile) {
    return { options, folder, files: [], issues: [{ severity: 'error', file: '', message: 'Choose at least one of desktop or mobile.' }] };
  }
  if (flatten(project.tree).length === 0) {
    return { options, folder, files: [], issues: [{ severity: 'error', file: '', message: 'The navigation is empty. Add some items first.' }] };
  }
  const model = buildModel(project, options, options.format === 'react' ? IMAGE_BASE_REACT : 'assets/images/');
  const icons = collectIcons(model.icons, options.icons === 'inline-svg');
  let files: ExportFile[];
  if (options.format === 'html') files = generateHtml(model, icons);
  else if (options.format === 'react') files = generateReact(model, icons);
  else files = generateJson(model, project);

  issues.push(...validateExport(files, { staticCss: options.css === 'static' }));
  const placeholders = model.items.flatMap(function walk(i): boolean[] { return [i.placeholder, ...i.children.flatMap(walk)]; }).filter(Boolean).length;
  if (placeholders && options.format !== 'html') {
    issues.push({ severity: 'warning', file: options.format === 'react' ? 'src/navigation/navigation.data.ts' : 'navigation.json', message: `${placeholders} link${placeholders === 1 ? ' has' : 's have'} no destination yet (href="#").` });
  }
  if (project.pattern === 'mobile' && options.desktop) {
    issues.push({ severity: 'warning', file: '', message: 'This project uses the Mobile pattern, so wide screens use the horizontal layout instead.' });
  }
  return { options, folder, files, issues };
}

export const hasErrors = (result: ExportResult) => result.issues.some((i) => i.severity === 'error');
/** A ZIP of the generated files inside one folder. */
export const zipExport = (result: ExportResult): Uint8Array =>
  createZip(result.files.map((f) => ({ path: `${result.folder}/${f.path}`, content: f.content })));
