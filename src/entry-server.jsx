/* eslint-disable react-refresh/only-export-components -- runs only at build time */
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App.jsx'

export { pages, notFound, SITE } from './data/pages'

export const render = (path) =>
  renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
  )
