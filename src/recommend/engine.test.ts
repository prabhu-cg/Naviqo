import { createItem, createProject } from '../model/factory';
import { projectFromTemplate } from '../model/templates';
import { recommend, WEIGHTS } from './engine';

describe('recommendation engine', () => {
  it('has weights summing to 1', () => {
    expect(Object.values(WEIGHTS).reduce((a, b) => a + b)).toBeCloseTo(1);
  });

  it('returns three different, explained patterns without changing content', () => {
    const project = projectFromTemplate('saas');
    const before = JSON.stringify(project);
    const result = recommend(project, { primaryDevice: 'desktop', priority: 'discovery' });
    expect(new Set(result.map((r) => r.pattern)).size).toBe(3);
    expect(result[0].pattern).toBe('mega');
    for (const r of result) {
      expect(r.why && r.responsive).toBeTruthy();
      expect(r.strengths.length && r.limitations.length).toBeTruthy();
    }
    expect(JSON.stringify(project)).toBe(before);
  });

  it('responds to structure and preferences', () => {
    expect(recommend(projectFromTemplate('docs'), { primaryDevice: 'desktop', priority: 'depth' })[0].pattern).toBe('sidebar');
    expect(recommend(projectFromTemplate('shop'), { primaryDevice: 'mobile', priority: 'simplicity' })[0].pattern).toBe('mobile');
  });

  it('offers only what the content supports', () => {
    expect(recommend(createProject({ name: 'x', pattern: 'horizontal' }))).toEqual([]);
    const flat = recommend({ tree: [createItem(), createItem()] }).map((r) => r.pattern);
    expect(flat.sort()).toEqual(['horizontal', 'mobile']);
  });
});
