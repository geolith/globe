import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

// House rules 16, 17 and 50-53 in this repo: the published package (src/)
// carries no TanStack dependency (the host owns the fetching), and the demo
// app (fixture/) uses the stack properly: Query for its fetches through
// fixture/app/utils/api/, Form for its one form, and no hand-built run-time
// table or chart outside the named layer. Expected results are written by
// hand here, never computed from the files under test.
const ROOT = join(__dirname, '..');

function walk(dir: string, out: string[] = []): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const name of entries) {
    if (
      [
        'node_modules',
        '.git',
        '.worktrees',
        '.nuxt',
        '.output',
        'dist',
        'coverage',
      ].includes(name)
    )
      continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(?:ts|vue)$/.test(name)) out.push(path);
  }
  return out;
}

const relative = (path: string): string =>
  path.slice(ROOT.length + 1).replaceAll('\\', '/');
const sourceFiles = walk(join(ROOT, 'src'));
const fixtureFiles = walk(join(ROOT, 'fixture'));
const all = [...sourceFiles, ...fixtureFiles];

describe('the published package keeps no TanStack dependency', () => {
  it('declares none in package.json dependencies or peerDependencies', () => {
    const manifest = JSON.parse(
      readFileSync(join(ROOT, 'package.json'), 'utf8'),
    ) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    const names = [
      ...Object.keys(manifest.dependencies ?? {}),
      ...Object.keys(manifest.peerDependencies ?? {}),
    ].filter((name) => name.startsWith('@tanstack/'));
    expect(names).toEqual([]);
  });

  it('imports none from src/', () => {
    const bad = sourceFiles
      .filter((path) => /@tanstack\//.test(readFileSync(path, 'utf8')))
      .map(relative);
    expect(bad).toEqual([]);
  });
});

describe('the demo app (fixture) uses the stack', () => {
  it('never uses useFetch, useLazyFetch or useAsyncData', () => {
    const bad = all
      .filter((path) =>
        /\b(?:useFetch|useLazyFetch|useAsyncData)\s*\(/.test(
          readFileSync(path, 'utf8'),
        ),
      )
      .map(relative);
    expect(bad).toEqual([]);
  });

  it('keeps bare fetch and $fetch in fixture/app/utils/api/ only', () => {
    const bad: string[] = [];
    for (const path of fixtureFiles) {
      const rel = relative(path);
      if (rel.startsWith('fixture/app/utils/api/')) continue;
      readFileSync(path, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (/\bfetch\s*\(|\$fetch\s*\(/.test(line))
            bad.push(`${rel}:${index + 1}: ${line.trim()}`);
        });
    }
    expect(bad).toEqual([]);
  });

  it('draws its one form as TanStack Form with a schema in fixture/app/types/forms', () => {
    const forms = all.filter((path) =>
      /<form\b/.test(readFileSync(path, 'utf8')),
    );
    expect(forms.map(relative)).toEqual([
      'fixture/app/components/ModelPicker.vue',
    ]);
    for (const path of forms) {
      const text = readFileSync(path, 'utf8');
      expect(text, relative(path)).toContain('form.Field');
      expect(text, relative(path)).toContain('<Field');
      expect(text, relative(path)).toContain('<FieldError');
    }
    const schemas = all
      .filter((path) =>
        /fixture\/app\/types\/forms\/[a-z0-9-]+\.ts$/.test(relative(path)),
      )
      .flatMap((path) =>
        [
          ...readFileSync(path, 'utf8').matchAll(
            /export const (\w+FormSchema)\b/g,
          ),
        ].map((match) => match[1]),
      );
    expect(schemas).toEqual(['modelFormSchema']);
  });

  it('imports @tanstack/vue-form as a value only in fixture/app/composables/use-*-form.ts', () => {
    const bad = all
      .filter((path) =>
        /import\s+(?!type\b)[^;]*?from\s+['"]@tanstack\/vue-form['"]/.test(
          readFileSync(path, 'utf8'),
        ),
      )
      .map(relative)
      .filter(
        (rel) =>
          !/^fixture\/app\/composables\/use-[a-z0-9-]+-form\.ts$/.test(rel),
      );
    expect(bad).toEqual([]);
  });

  it('imports @tanstack/vue-query only inside the fixture app', () => {
    const bad = all
      .filter((path) => /@tanstack\/vue-query/.test(readFileSync(path, 'utf8')))
      .map(relative)
      .filter((rel) => !rel.startsWith('fixture/app/'));
    expect(bad).toEqual([]);
  });

  // The published package keeps its own Escape listener (src/ imports no
  // TanStack), so the shortcut guard is scoped to the demo app, where the host
  // stack is allowed. A hand-written debounce/throttle is never allowed.
  it('keeps shortcuts and timing helpers out of the demo app', () => {
    const bad = fixtureFiles
      .filter((path) => {
        const text = readFileSync(path, 'utf8');
        return (
          /addEventListener\(\s*['"]key(?:down|up)['"]/.test(text) ||
          /\b(?:useDebounceFn|useThrottleFn|useMagicKeys|onKeyStroke|useKeyModifier)\s*\(/.test(
            text,
          ) ||
          /\b(?:function|const|let)\s+(?:debounce|throttle|throttleLatest)\b/.test(
            text,
          )
        );
      })
      .map(relative);
    expect(bad).toEqual([]);
  });

  it('names no TanStack Table, Virtual or Charts value outside its layer (none used today)', () => {
    const bad = all
      .filter((path) =>
        /@tanstack\/(?:vue-table|vue-virtual|charts|vue-charts)/.test(
          readFileSync(path, 'utf8'),
        ),
      )
      .map(relative);
    expect(bad).toEqual([]);
    expect(
      all
        .filter(
          (path) =>
            /v-for=/.test(readFileSync(path, 'utf8')) &&
            /<table\b/.test(readFileSync(path, 'utf8')),
        )
        .map(relative),
    ).toEqual([]);
  });
});
