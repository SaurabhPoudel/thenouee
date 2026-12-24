import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import '@fontsource/cormorant-garamond/latin-500.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import './index.css'
import { finishLoading } from './lib/loading'

// The built page already holds its words, for search engines. The script draws it afresh, with the visitor's saved rug.
document.getElementById('root')!.replaceChildren()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
void finishLoading()
