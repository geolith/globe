import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite-plus';
import Vue from 'unplugin-vue/rolldown';

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
  },
  pack: {
    entry: ['src/index.ts'],
    format: ['esm'],
    platform: 'neutral',
    sourcemap: true,
    // The experience's stylesheet is plain CSS the host imports once
    // (`@geolith/globe/style.css`); it is copied, not bundled into the JS.
    copy: [
      { from: 'src/style.css', to: 'dist' },
      { from: 'src/workbench/workbench.css', to: 'dist' },
    ],
    plugins: [Vue({ isProduction: true })],
    // The declarations for `.vue` come from vue-tsc through the pack's own
    // dts pass: oxc alone cannot type an SFC.
    dts: {
      tsc: { vue: true },
      tsconfig: './tsconfig.json',
    },
    deps: {
      // Every one of these is the caller's copy: bundling a second Vue, MapLibre
      // or weather layer would fork the runtime state (house rule on duplicate
      // framework copies).
      neverBundle: [
        'vue',
        'maplibre-gl',
        '@geoql/maplibre-gl-weather',
        'reka-ui',
      ],
    },
  },
  lint: {
    plugins: ['typescript', 'vue', 'import'],
    ignorePatterns: [
      'dist',
      'node_modules',
      'coverage',
      '*.config.ts',
      'fixture/.nuxt',
      'fixture/.output',
      // Vendored shadcn-vue parts (kept equal to upstream): type-checked by
      // the fixture's own Nuxt project, not the root one.
      'fixture/app/components/ui',
      'test-results',
      'playwright-report',
    ],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    rules: {
      'no-console': ['error', { allow: ['error'] }],
      'no-debugger': 'error',
      eqeqeq: 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/no-unused-vars': 'error',
      'typescript/no-floating-promises': 'error',
      'import/no-cycle': 'error',
      'import/no-duplicates': 'error',
    },
  },
  fmt: {
    printWidth: 80,
    semi: true,
    singleQuote: true,
    tabWidth: 2,
    trailingComma: 'all',
    bracketSpacing: true,
    arrowParens: 'always',
    endOfLine: 'lf',
    vueIndentScriptAndStyle: true,
    ignorePatterns: [
      'dist',
      'node_modules',
      'coverage',
      'pnpm-lock.yaml',
      'CHANGELOG.md',
      'fixture/.nuxt',
      'fixture/.output',
      'test-results',
      'playwright-report',
    ],
  },
});
