// @vitest-environment node
// The devtools are development only: the fixture's built client output must
// contain none of them. The first test is a source guard (it runs without a
// build); the second greps `fixture/.output/public` when a build exists.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vite-plus/test';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const WRAPPER = join(ROOT, 'fixture/app/components/devtools-panel.client.vue');
const OUTPUT = join(ROOT, 'fixture/.output/public');

const DEVTOOLS = ['@tanstack/vue-devtools', '@tanstack/vue-query-devtools'];

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

describe('devtools', () => {
  it('imports every devtools package inside the import.meta.dev branch', () => {
    const source = readFileSync(WRAPPER, 'utf8');
    const guard = source.indexOf('if (!import.meta.dev) return;');
    expect(guard).toBeGreaterThan(0);
    for (const name of DEVTOOLS) {
      expect(source.indexOf(`import('${name}')`)).toBeGreaterThan(guard);
    }
  });

  it('ships no devtools in the fixture build', () => {
    if (!existsSync(OUTPUT)) return; // no build in this checkout
    const found: string[] = [];
    for (const path of walk(OUTPUT)) {
      if (!/\.(?:js|mjs|css|html)$/.test(path)) continue;
      const text = readFileSync(path, 'utf8');
      for (const name of DEVTOOLS) {
        if (text.includes(name)) found.push(`${path}: ${name}`);
      }
      if (text.includes('TanStackDevtools'))
        found.push(`${path}: TanStackDevtools`);
    }
    expect(found).toEqual([]);
  });
});
