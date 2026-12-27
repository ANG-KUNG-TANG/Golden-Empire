import { createRoot } from 'react-dom/client'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/eb-garamond/latin-500.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import './styles/global.css'
import { WarTable } from './features/battle/command/WarTable'

const root = document.getElementById('root')
if (root) createRoot(root).render(<WarTable />)
