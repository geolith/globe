import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query';
import { defineNuxtPlugin } from 'nuxt/app';

// TanStack Query for the demo app's field-grid reads: the typed fetchers live
// in app/utils/api/, and the pages load through one client. The package
// (src/) carries no TanStack dependency; the host owns the fetching.
export default defineNuxtPlugin((nuxtApp) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 },
    },
  });
  nuxtApp.vueApp.use(VueQueryPlugin, { queryClient });
});
