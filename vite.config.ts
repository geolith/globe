import { defineConfig } from 'vite-plus';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
  },
  pack: {
    entry: ['src/index.ts'],
    format: ['esm'],
    platform: 'neutral',
    sourcemap: true,
    // Oxc emits the declarations (`isolatedDeclarations` in tsconfig); the tsgo
    // generator needs TypeScript 7.1, which is still a beta.
    dts: true,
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
    plugins: ['typescript', 'import'],
    ignorePatterns: ['dist', 'node_modules', 'coverage', '*.config.ts'],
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
    ignorePatterns: [
      'dist',
      'node_modules',
      'coverage',
      'pnpm-lock.yaml',
      'CHANGELOG.md',
    ],
  },
});
