import catalog from './shared/config/catalog.json'
export default defineNuxtConfig({
  ssr: false,
  modules: ['@pinia/nuxt', '@nuxt/ui'],
  ui: { fonts: false },
  devtools: { enabled: false },
  typescript: {
    strict: true,
    tsConfig: { vueCompilerOptions: { plugins: [] } },
  },
  css: ['~/assets/main.css'],
  app: {
    head: {
      title: 'SIPMI · Sistem Informasi PMI',
      htmlAttrs: { lang: 'id' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#c71930' },
      ],
      link: [{ rel: 'manifest', href: '/manifest.webmanifest' }],
    },
  },
  nitro: {
    // Netlify auto-selects the `netlify-static` preset, which writes to `dist/`.
    // Pin the output so precache, preview and netlify.toml all use the same folder.
    output: { publicDir: '.output/public' },
    prerender: {
      routes: [
        ...catalog.routes,
        ...[
          'patient',
          'funeral',
          'assignments',
          'assignments/detail',
          'reports',
        ].map((p) => '/services/non-emergency/' + p),
      ],
      crawlLinks: false,
    },
  },
})
