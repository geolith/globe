import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

const root = join(__dirname, '..');
const CSS_IMPORT = /import\s+['"][^'"]+\.css['"]/;

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return sources(path);
    return /\.(?:ts|vue)$/.test(e.name) ? [path] : [];
  });
}

// A host imports the package's JS in its unit tests under plain Node, which
// cannot load a stylesheet: CSS reaches a host only through `style.css`.
describe('the package entry', () => {
  it('imports no stylesheet from its JS', () => {
    const found = sources(join(root, 'src')).filter((f) =>
      CSS_IMPORT.test(readFileSync(f, 'utf8')),
    );
    expect(found).toEqual([]);
  });

  it.skipIf(!existsSync(join(root, 'dist/index.js')))(
    'the built entry has no stylesheet import and loads under plain Node',
    () => {
      expect(readFileSync(join(root, 'dist/index.js'), 'utf8')).not.toMatch(
        CSS_IMPORT,
      );
      const out = execFileSync(
        process.execPath,
        [
          '-e',
          "import('./dist/index.js').then((m) => console.log(typeof m.GlobeShell))",
        ],
        { cwd: root, encoding: 'utf8' },
      );
      expect(out.trim()).toBe('object');
    },
  );

  it('ships the map library control styles inside its own style.css', () => {
    expect(readFileSync(join(root, 'src/style.css'), 'utf8')).toContain(
      "@import '@geoql/v-maplibre/style.css'",
    );
  });
});
