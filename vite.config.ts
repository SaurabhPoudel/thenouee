import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// The website is built with separate, cacheable files. `npm run build:single` packs everything into one index.html for previews.
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    plugins: [react(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
    build: { outDir: single ? 'dist-single' : 'dist', copyPublicDir: !single, chunkSizeWarningLimit: 4000, ...(single && { assetsInlineLimit: 100_000_000 }) },
  }
})
