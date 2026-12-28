import { render } from 'preact'
import { Counter } from './counter'
import logo from './logo.svg'
import './app.css'

render(
  <>
    <img src={logo} alt="Subito" />
    <Counter start={0} />
  </>,
  document.getElementById('app')!,
)

// Run this file again when it or something it imports changes, instead of reloading the page.
import.meta.hot?.accept()
