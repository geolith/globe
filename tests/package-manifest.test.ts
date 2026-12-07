import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

const manifest = JSON.parse(
  readFileSync(join(__dirname, '..', 'package.json'), 'utf8'),
) as {
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

// A host carries these itself. Shipped as dependencies they could resolve a
// second copy beside the host's, and Vue provide/inject between VMap and its
// controls breaks silently across two copies.
const HOST_OWNED = [
  'vue',
  'maplibre-gl',
  '@geoql/maplibre-gl-weather',
  '@geoql/v-maplibre',
  'reka-ui',
];

describe('the package manifest', () => {
  it('ships nothing the host owns as a dependency; each is a peer', () => {
    for (const name of HOST_OWNED) {
      expect(manifest.dependencies?.[name], name).toBeUndefined();
      expect(manifest.peerDependencies?.[name], name).toBeDefined();
    }
  });

  it('ranges are caret + number (or a floor), never an exact pin of a release', () => {
    const ranges = {
      ...manifest.dependencies,
      ...manifest.peerDependencies,
    };
    for (const [name, range] of Object.entries(ranges))
      expect(range, name).toMatch(/^(?:\^|>=)\d/);
  });

  it('the package tests against each peer it declares', () => {
    for (const name of Object.keys(manifest.peerDependencies ?? {}))
      expect(manifest.devDependencies?.[name], name).toBeDefined();
  });
});
