import { projectFromTemplate } from '../model/templates';
import { DEFAULT_EXPORT_OPTIONS, generateExport } from './index';

it('ships the real stylesheet, not an empty one', () => {
  const css = generateExport(projectFromTemplate('saas'), DEFAULT_EXPORT_OPTIONS).files.find((f) => f.path === 'navigation.css')!.content as string;
  expect(css.length).toBeGreaterThan(8000);
  expect(css).toContain('.nv-megabar');
  expect(css).toContain('prefers-reduced-motion');
});
