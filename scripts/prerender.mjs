// Runs after the build. Writes one HTML file per page, with its own title, description and text,
// so search engines and AI assistants can read the site without running any script.
// Also writes 404.html, sitemap.xml and robots.txt.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { pages, notFound, render, SITE } from '../dist-ssr/entry-server.js'

const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const template = await readFile('dist/index.html', 'utf8')
const room = await readFile('room/home.html', 'utf8') // the home page is the 3D room, a plain page without React

function build({ path, title, description, image = '/og.jpg', data }) {
  const url = SITE + path
  const tags = [
    `<title>${escape(title)}</title>`,
    `<meta name="description" content="${escape(description)}" />`,
  ]
  if (data) {
    const graph = JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')
    tags.push(
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:type" content="website" />`,
      `<meta property="og:title" content="${escape(title)}" />`,
      `<meta property="og:description" content="${escape(description)}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${SITE}${image}" />`,
      `<meta name="twitter:card" content="summary_large_image" />`,
      `<script type="application/ld+json">${graph}</script>`,
    )
  } else tags.push('<meta name="robots" content="noindex" />')
  if (path === '/') return room.replace('<!--head-->', () => tags.join('\n'))
  return template.replace('<!--head-->', () => tags.join('\n    ')).replace('<!--app-->', () => render(path))
}

for (const page of pages) {
  await mkdir(`dist${page.path}`, { recursive: true })
  await writeFile(`dist${page.path === '/' ? '' : page.path}/index.html`, build(page))
}
await writeFile('dist/404.html', build({ ...notFound, path: '/404' }))
await writeFile(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n')}
</urlset>
`,
)
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
await rm('dist-ssr', { recursive: true })
console.log(`${pages.length} pages, 404.html, sitemap.xml and robots.txt written`)
