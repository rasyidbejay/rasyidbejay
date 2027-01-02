import { readFile } from 'node:fs/promises'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// While developing, the home page is the 3D room in room/home.html. The build does the same in scripts/prerender.mjs.
const roomHome = {
  name: 'room-home',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url.split('?')[0] !== '/') return next()
      res.setHeader('content-type', 'text/html')
      res.end(await readFile('room/home.html', 'utf8'))
    })
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), roomHome],
  base: '/',
})
