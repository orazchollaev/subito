import { label } from '@/label'
import logo from './logo.svg'
import texts from './texts.json'
import './app.css'

const image = Object.assign(new Image(), { src: logo, alt: '', width: 96 })
const button = document.createElement('button')

let count = 0
const update = () => (button.textContent = label(texts.button, count))
button.onclick = () => {
  count++
  update()
}
update()

document.getElementById('app')?.append(image, button)
