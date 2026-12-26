import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles'
import { Add } from './Add'

createRoot(document.getElementById('root')!).render(<StrictMode><Add /></StrictMode>)
