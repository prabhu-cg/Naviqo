/** Checks generated files before they are offered for download. Errors block the download; warnings are shown. */
import { hasSafeScheme } from '../model/url';
import type { ExportFile, ExportIssue } from './types';

const text = (file: ExportFile) => (typeof file.content === 'string' ? file.content : '');
const ext = (path: string) => path.slice(path.lastIndexOf('.') + 1).toLowerCase();

/** Reports unbalanced brackets in code, ignoring strings, comments and template text. */
export function bracketProblem(code: string): string | null {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    const next = code[i + 1];
    if (c === '/' && next === '/') { i = code.indexOf('\n', i); if (i < 0) break; continue; }
    if (c === '/' && next === '*') { const end = code.indexOf('*/', i + 2); if (end < 0) return 'Unterminated comment.'; i = end + 2; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < code.length && code[j] !== c && code[j] !== '\n') j += code[j] === '\\' ? 2 : 1;
      if (code[j] !== c) return 'Unterminated string.';
      i = j + 1;
      continue;
    }
    if (c === '`') {
      let j = i + 1;
      let depth = 0;
      while (j < code.length && !(code[j] === '`' && depth === 0)) {
        if (code[j] === '\\') j += 2;
        else if (code[j] === '$' && code[j + 1] === '{') { depth++; j += 2; }
        else if (code[j] === '}' && depth > 0) { depth--; j++; }
        else j++;
      }
      if (code[j] !== '`') return 'Unterminated template string.';
      i = j + 1;
      continue;
    }
    // Regex literals and JSX text are not parsed; the TypeScript and JSX in these files avoid ambiguous slashes.
    if ('([{'.includes(c)) stack.push(c);
    else if (c in pairs) {
      if (stack.pop() !== pairs[c]) return `Unexpected "${c}".`;
    }
    i++;
  }
  return stack.length ? `Unclosed "${stack[stack.length - 1]}".` : null;
}

function checkCss(file: ExportFile, issues: ExportIssue[], expectStatic: boolean) {
  const css = text(file).replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  for (const c of css) {
    if (c === '{') depth++;
    if (c === '}') depth--;
    if (depth < 0) break;
  }
  if (depth !== 0) issues.push({ severity: 'error', file: file.path, message: 'The stylesheet has unbalanced braces.' });
  if (expectStatic && /var\(\s*--nv-/.test(css)) issues.push({ severity: 'error', file: file.path, message: 'A design token was not resolved in the static stylesheet.' });
  if (/expression\(|javascript:|@import\s+url\(\s*['"]?\s*(?!https:)/i.test(css)) issues.push({ severity: 'error', file: file.path, message: 'The stylesheet contains an unsafe construct.' });
}

function checkHtml(file: ExportFile, issues: ExportIssue[]) {
  if (typeof DOMParser === 'undefined') return;
  const html = text(file);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const report = (severity: ExportIssue['severity'], message: string) => issues.push({ severity, file: file.path, message });

  const ids = new Map<string, number>();
  doc.querySelectorAll('[id]').forEach((el) => ids.set(el.id, (ids.get(el.id) ?? 0) + 1));
  for (const [id, count] of ids) if (count > 1) report('error', `The id "${id}" is used ${count} times.`);

  doc.querySelectorAll('[aria-controls]').forEach((el) => {
    const target = el.getAttribute('aria-controls')!;
    if (!doc.getElementById(target)) report('error', `aria-controls points to a missing element: #${target}.`);
  });

  let placeholders = 0;
  doc.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href')!;
    if (!hasSafeScheme(href)) report('error', `Unsafe link address: ${href.slice(0, 40)}.`);
    if (href === '#') placeholders++;
    if (a.getAttribute('target') === '_blank' && !/noopener/.test(a.getAttribute('rel') ?? '')) report('error', 'A link that opens a new tab is missing rel="noopener".');
  });
  if (placeholders && file.path === 'navigation.html') report('warning', `${placeholders} link${placeholders === 1 ? ' has' : 's have'} no destination yet (href="#").`);

  doc.querySelectorAll('*').forEach((el) => {
    for (const name of el.getAttributeNames()) if (name.startsWith('on')) report('error', `Inline event handler "${name}" found.`);
  });
  doc.querySelectorAll('button').forEach((button) => {
    if (!button.textContent?.trim() && !button.getAttribute('aria-label')) report('error', 'A button has no accessible name.');
  });
  doc.querySelectorAll('nav').forEach((nav) => {
    if (!nav.getAttribute('aria-label') && !nav.getAttribute('aria-labelledby')) report('error', 'A nav landmark has no label.');
  });
  doc.querySelectorAll('img').forEach((img) => {
    if (!img.hasAttribute('alt')) report('error', 'An image has no alt attribute.');
  });
  if (file.path === 'navigation.html' && doc.querySelector('script')) report('error', 'The fragment contains a script.');
}

function checkImports(files: ExportFile[], issues: ExportIssue[]) {
  const paths = new Set(files.map((f) => f.path));
  for (const file of files) {
    if (!/\.(tsx?|jsx?)$/.test(file.path)) continue;
    const dir = file.path.slice(0, file.path.lastIndexOf('/') + 1);
    for (const match of text(file).matchAll(/(?:from|import)\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const parts = (dir + match[1]).split('/');
      const out: string[] = [];
      for (const part of parts) part === '..' ? out.pop() : part !== '.' && out.push(part);
      const base = out.join('/');
      const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].some((p) => paths.has(p));
      if (!found) issues.push({ severity: 'error', file: file.path, message: `Imports a file that is not in the export: ${match[1]}.` });
    }
  }
}

export function validateExport(files: ExportFile[], options: { staticCss: boolean }): ExportIssue[] {
  const issues: ExportIssue[] = [];
  if (!files.length) return [{ severity: 'error', file: '', message: 'Nothing was generated.' }];
  const seen = new Set<string>();
  for (const file of files) {
    if (seen.has(file.path)) issues.push({ severity: 'error', file: file.path, message: 'Two files have the same path.' });
    seen.add(file.path);
    if (file.path.startsWith('/') || file.path.split('/').includes('..') || /[\0\\]/.test(file.path)) issues.push({ severity: 'error', file: file.path, message: 'The file path is not safe.' });
    const empty = typeof file.content === 'string' ? !file.content.trim() : file.content.length === 0;
    if (empty) issues.push({ severity: 'error', file: file.path, message: 'The file is empty.' });
    const kind = ext(file.path);
    if (kind === 'json') {
      try { JSON.parse(text(file)); } catch { issues.push({ severity: 'error', file: file.path, message: 'The JSON is not valid.' }); }
    } else if (kind === 'css') checkCss(file, issues, options.staticCss);
    else if (kind === 'html') checkHtml(file, issues);
    else if (kind === 'js') {
      try { new Function(text(file)); } catch (error) { issues.push({ severity: 'error', file: file.path, message: `The script does not parse: ${(error as Error).message}` }); }
    } else if (kind === 'ts' || kind === 'tsx') {
      const problem = bracketProblem(text(file));
      if (problem) issues.push({ severity: 'error', file: file.path, message: problem });
    }
  }
  checkImports(files, issues);
  return issues;
}
