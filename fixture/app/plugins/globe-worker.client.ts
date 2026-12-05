import { defineNuxtPlugin } from 'nuxt/app';
import { setWorkerUrl } from 'maplibre-gl';

// Nuxt's Vite build does not emit MapLibre's worker chunk; hand it the URL the
// bundler produced, as a host must.
export default defineNuxtPlugin(() => {
  const url = new URL(
    '../../node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs',
    import.meta.url,
  );
  setWorkerUrl(url.toString());
});
