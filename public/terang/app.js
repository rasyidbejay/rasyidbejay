import { analyse } from './analyse.js'
import * as samples from './samples.js'

const $ = (id) => document.getElementById(id)
const source = $('source')
const buttons = [...document.querySelectorAll('.switch button')]

const make = (tag, text, className) => {
  const el = document.createElement(tag)
  if (text !== undefined) el.textContent = text
  if (className) el.className = className
  return el
}

function show() {
  const html = source.value.trim()
  const result = analyse(new DOMParser().parseFromString(html, 'text/html'))
  const lit = result.wordCount > 0

  // The whole page goes dark when there is nothing to read
  document.body.classList.toggle('lit', lit)
  document.querySelector('meta[name="theme-color"]').content = lit ? '#ffd21f' : '#141310'
  $('count').textContent = result.wordCount.toLocaleString('en')
  $('unit').textContent = `${result.wordCount === 1 ? 'word' : 'words'} a crawler can read`

  // Text only, never markup: the pasted page is not trusted
  $('page').replaceChildren(
    ...(lit
      ? result.lines.map(({ tag, text }) => make('p', text, /^h[1-6]$|^li$/.test(tag) ? tag : 'text'))
      : [make('p', html ? 'Nothing here. Any text on this page only appears after scripts run.' : 'Paste a page to begin.', 'text')]),
  )
  $('page').scrollTop = 0

  $('checks').hidden = !html
  $('score').textContent = `${result.passed} of ${result.checks.length}`
  $('list').replaceChildren(
    ...result.checks.map(({ name, pass, found, fix }) => {
      const li = make('li', undefined, pass ? 'pass' : 'fail')
      li.append(make('b', pass ? 'Pass' : 'Fix'), make('strong', name), make('span', found))
      if (!pass) li.append(make('p', fix))
      return li
    }),
  )
}

const press = (chosen) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === chosen)))

buttons.forEach((button) =>
  button.addEventListener('click', () => {
    press(button)
    source.value = samples[button.dataset.sample] || ''
    source.scrollTop = 0
    show()
    if (button.id === 'own') source.focus()
  }),
)
source.addEventListener('input', () => {
  press($('own'))
  show()
})

source.value = samples.ready
show()
