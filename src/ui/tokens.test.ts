/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { contrastRatio } from '../theme/themes';

const read = (name: string) => readFileSync(`src/ui/${name}`, 'utf8');
const block = (selector: string) =>
  Object.fromEntries(
    [...read('tokens.css').split(`${selector} {`)[1].split('}')[0].matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]),
  );

describe('design tokens', () => {
  const light = block(':root');
  const themes = { light, dark: { ...light, ...block('.dark') } };

  it.each(Object.entries(themes))('%s text meets WCAG AA', (_, t) => {
    for (const ground of [t.background, t.surface, t.muted, t.accent]) {
      expect(contrastRatio(t.foreground, ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t['muted-foreground'], ground)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t['primary-text'], ground)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrastRatio(t['primary-foreground'], t.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.destructive, t.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(t.input, t.background)).toBeGreaterThanOrEqual(3);
  });

  it('keeps literal colours out of the app stylesheet', () => {
    for (const file of ['app.css', 'shared.css', '../site/site.css']) {
      expect(read(file).match(/#[0-9a-f]{3,8}\b/gi), file).toBeNull();
    }
  });
});
