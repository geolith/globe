// The console's shape, in miniature: SSR, a ClientOnly globe, and a pane that
// has no size when the data arrives. If the shared component can host here it
// can host in the console.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-05',
  devtools: { enabled: false },
  ssr: true,
  components: [{ path: '~/components/ui', pathPrefix: false }],
  app: {
    head: { title: 'globe fixture' },
  },
  vite: {
    // The hydration guard builds with HYDRATION_DETAILS=1 so Vue names the
    // mismatching node; a deploy never sets it.
    define:
      process.env.HYDRATION_DETAILS === '1'
        ? { __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'true' }
        : {},
    optimizeDeps: { include: ['maplibre-gl'] },
  },
});
