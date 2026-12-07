// A fallback for tooling that type-checks a `.vue` import without the Vue
// plugin (oxlint's type-aware pass). vue-tsc resolves the real SFC types first;
// this only stops the plain `tsc` view from failing to find the module.
declare module '*.vue' {
  import type { DefineComponent } from 'vue';
  const component: DefineComponent<
    Record<string, unknown>,
    Record<string, unknown>,
    unknown
  >;
  export default component;
}

declare module '@geoql/v-maplibre/style.css';
