// Reads a parsed page the way a crawler does when it does not run scripts.
// Takes a Document, so it works with DOMParser in the browser and linkedom in the tests.

const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG', 'IFRAME', 'CANVAS'])
const BLOCK = new Set(
  'ADDRESS ARTICLE ASIDE BLOCKQUOTE DD DIV DL DT FIGCAPTION FIGURE FOOTER FORM H1 H2 H3 H4 H5 H6 HEADER LI MAIN NAV OL P PRE SECTION TABLE TBODY TD TH THEAD TR UL'.split(' '),
)
export const MIN_WORDS = 100

const tidy = (s) => (s || '').replace(/\s+/g, ' ').trim()
const words = (s) => (s ? s.split(' ').length : 0)

// The readable text in order, as [{ tag, text }]
export function readable(doc) {
  const out = []
  let line = ''
  const flush = (tag) => {
    const text = tidy(line)
    if (text) out.push({ tag, text })
    line = ''
  }
  const walk = (node, tag) => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) line += child.textContent
      if (child.nodeType !== 1) continue
      const name = child.tagName.toUpperCase()
      if (SKIP.has(name) || child.hasAttribute('hidden')) continue
      if (name === 'BR') line += ' '
      else if (BLOCK.has(name)) {
        flush(tag)
        walk(child, name.toLowerCase())
        flush(name.toLowerCase())
      } else walk(child, tag)
    }
  }
  if (doc.body) walk(doc.body, 'p')
  flush('p')
  return out
}

function structuredData(doc) {
  const types = []
  let broken = false
  const collect = (item) => {
    if (Array.isArray(item)) return item.forEach(collect)
    if (!item || typeof item !== 'object') return
    if (item['@type']) types.push(...[item['@type']].flat())
    if (item['@graph']) collect(item['@graph'])
  }
  for (const el of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      collect(JSON.parse(el.textContent))
    } catch {
      broken = true
    }
  }
  return { types: [...new Set(types)], broken }
}

export function analyse(doc) {
  const attr = (selector, name) => tidy(doc.querySelector(selector)?.getAttribute(name))
  const lines = readable(doc)
  const wordCount = lines.reduce((n, l) => n + words(l.text), 0)
  const title = tidy(doc.querySelector('title')?.textContent)
  const description = attr('meta[name="description"]', 'content')
  const h1 = lines.filter((l) => l.tag === 'h1').length
  const h2 = lines.filter((l) => l.tag === 'h2').length
  const images = [...doc.querySelectorAll('img')]
  const noAlt = images.filter((i) => !i.hasAttribute('alt')).length
  const links = [...doc.querySelectorAll('a[href]')].filter((a) => !/^(#|javascript:)/i.test(a.getAttribute('href'))).length
  const data = structuredData(doc)
  const noindex = /noindex|none/i.test(attr('meta[name="robots"]', 'content'))

  const checks = [
    ['Text to read', wordCount >= MIN_WORDS, `${wordCount} words`, `Send at least ${MIN_WORDS} words in the HTML itself, before any script runs.`],
    ['Page title', Boolean(title), title ? `${title.length} characters` : 'Missing', 'Add a title that says what this page is about.'],
    ['Description', Boolean(description), description ? `${description.length} characters` : 'Missing', 'Add one or two plain sentences that sum up the page.'],
    ['One main heading', h1 === 1, `${h1} found`, 'Use exactly one H1 with text in it.'],
    ['Section headings', h2 > 0, `${h2} found`, 'Break the page up with H2 headings. Questions people ask work well.'],
    ['Links to follow', links > 0, `${links} found`, 'Use normal links with an address, so a crawler can reach your other pages.'],
    ['Structured data', data.types.length > 0 && !data.broken, data.broken ? 'Cannot be read' : data.types.join(', ') || 'Missing', 'Add JSON-LD that says who you are and what the page is.'],
    ['Canonical link', Boolean(attr('link[rel="canonical"]', 'href')), attr('link[rel="canonical"]', 'href') ? 'Set' : 'Missing', 'Add a canonical link, so copies of the page point to one address.'],
    ['Page language', Boolean(attr('html', 'lang')), attr('html', 'lang') || 'Missing', 'Set lang on the html tag, such as en or ms.'],
    ['Sharing preview', Boolean(attr('meta[property="og:title"]', 'content') && attr('meta[property="og:image"]', 'content')), attr('meta[property="og:image"]', 'content') ? 'Set' : 'Missing', 'Add og:title and og:image, so shared links show a picture.'],
    ['Image descriptions', noAlt === 0, images.length ? `${images.length - noAlt} of ${images.length}` : 'No images', 'Give every image an alt text. Leave it empty if the image is only decoration.'],
    ['Allowed in search', !noindex, noindex ? 'Blocked by noindex' : 'Not blocked', 'Remove noindex if you want this page to be found.'],
  ].map(([name, pass, found, fix]) => ({ name, pass, found, fix }))

  return { lines, wordCount, title, description, checks, passed: checks.filter((c) => c.pass).length }
}
