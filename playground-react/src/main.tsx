import { createRoot, type Root } from 'react-dom/client'
import { Counter } from './Counter'
import './app.css'

// This file runs again after a change. React allows only one root, so keep it on the element.
const container = document.getElementById('app') as HTMLElement & { root?: Root }
container.root ??= createRoot(container)
container.root.render(<Counter start={0} />)

import.meta.hot?.accept()
