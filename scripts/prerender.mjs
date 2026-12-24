// Writes the page's words into dist/index.html, because most AI crawlers read the HTML and never run the script.
import { readFile, rm, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'vite'

const temp = resolve('node_modules/.prerender'), page = 'dist/index.html', slot = '<div id="root"></div>'
await build({ logLevel: 'warn', build: { ssr: 'src/prerender.tsx', outDir: temp, emptyOutDir: true, copyPublicDir: false } })
const { render } = await import(pathToFileURL(`${temp}/prerender.js`).href)
const html = await readFile(page, 'utf8')
if (!html.includes(slot)) throw new Error(`${page} has no empty root to fill`)
await writeFile(page, html.replace(slot, () => `<div id="root">${render()}</div>`))
await rm(temp, { recursive: true })
console.log('Prerendered', page)
