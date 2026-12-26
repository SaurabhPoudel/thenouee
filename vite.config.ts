import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { logo } from './src/config/logo.ts'
import { site } from './src/config/site.ts'
import { fileField, forms } from './src/config/forms.ts'

const netlify = process.env.NETLIFY === 'true'

/** Netlify finds forms in the built HTML, so each one is written there as a hidden outline. */
const formOutlines: Plugin = {
  name: 'netlify-form-outlines',
  transformIndexHtml: () => Object.values(forms).map((f) => ({
    tag: 'form', injectTo: 'body', attrs: { name: f.name, method: 'POST', 'data-netlify': 'true', hidden: true },
    children: [
      ...f.fields.map((n) => `<input type="hidden" name="${n}">`),
      ...Array.from({ length: f.files }, (_, i) => `<input type="file" name="${fileField(i)}">`),
    ].join(''),
  })),
}

const wordmark = `<svg viewBox="${logo.viewBox}" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${logo.path}"/></svg>`

/** Puts the wordmark into the loading screen, so it is there before any script has arrived, and into the bar of the other pages. */
const loadingLogo: Plugin = {
  name: 'loading-logo',
  transformIndexHtml: (html) => html.replace('<!--logo-->', `<div>${wordmark}<div class="thread"></div></div>`).replace('<!--wordmark-->', wordmark),
}

/** Tells search engines who Nouée is. Only confirmed facts belong here: no reviews, addresses or stock. */
const aboutUs: Plugin = {
  name: 'about-us',
  transformIndexHtml: (html, { path }) => {
    if (path !== '/index.html') return
    const url = 'https://thenouee.com/', id = `${url}#organization`
    const description = html.match(/<meta name="description" content="([^"]+)">/)![1]
    return [{
      tag: 'script', injectTo: 'head', attrs: { type: 'application/ld+json' },
      children: JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'Organization', '@id': id, name: site.brandName, alternateName: 'Nouee', url, logo: `${url}icon-512.png`, description, email: site.email, sameAs: site.social.filter((s) => s.profile).map((s) => s.url) },
          { '@type': 'WebSite', '@id': `${url}#website`, name: site.brandName, alternateName: ['Nouee', 'thenouee.com'], url, inLanguage: 'en', publisher: { '@id': id } },
        ],
      }),
    }]
  },
}

/** The single file carries its pictures inside it, so there is nothing to fetch early. */
const noPreload: Plugin = {
  name: 'no-preload',
  transformIndexHtml: { order: 'pre', handler: (html) => html.replace(/<link rel="preload"[^>]*>\n/, '') },
}

// The website is built with separate, cacheable files. `npm run build:single` packs everything into one index.html for previews.
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    define: { __NETLIFY__: JSON.stringify(netlify) },
    plugins: [react(), tailwindcss(), loadingLogo, aboutUs, ...(netlify ? [formOutlines] : []), ...(single ? [noPreload, viteSingleFile()] : [])],
    build: { outDir: single ? 'dist-single' : 'dist', copyPublicDir: !single, chunkSizeWarningLimit: 4000, ...(!single && { rolldownOptions: { input: ['index.html', 'works/page.html', 'add/index.html'] } }), ...(single && { assetsInlineLimit: 100_000_000 }) },
  }
})
