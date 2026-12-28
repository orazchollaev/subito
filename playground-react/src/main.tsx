import { createRoot, type Root } from 'react-dom/client'
import { Counter } from './Counter'
import logo from './logo.svg'
import './app.css'

// This file runs again after a change. React allows only one root, so keep it on the element.
const container = document.getElementById('app') as HTMLElement & { root?: Root }
container.root ??= createRoot(container)
container.root.render(
  <>
    <img src={logo} alt="Subito" />
    <Counter start={0} />
  </>,
)

import.meta.hot?.accept()
