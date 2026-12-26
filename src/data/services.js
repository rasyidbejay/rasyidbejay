// The five kinds of work. The same ids drive Services, the Work filters and the home page flight.
export const services = [
  {
    id: 'seo-geo',
    name: 'SEO + GEO',
    line: 'Get found on Google, and quoted by AI assistants.',
    text: 'GEO means writing and building pages so that tools like ChatGPT and Perplexity can read them, trust them and link to them.',
    includes: [
      'Technical site audits',
      'Page titles, headings and structure',
      'Structured data',
      'Sitemaps and indexing fixes',
      'Pages that answer real questions',
    ],
  },
  {
    id: 'wordpress',
    name: 'WordPress',
    line: 'A site your team can edit without calling a developer.',
    text: 'I set up the design and the building blocks. After that, changing a page is as easy as editing a document.',
    includes: ['Theme design and setup', 'Elementor or block editor builds', 'WooCommerce shops', 'Forms', 'Speed and search basics'],
  },
  {
    id: 'shopify',
    name: 'Shopify',
    line: 'A shop that is quick to browse and simple to buy from.',
    text: 'From a first theme to custom sections, set up so you can add products and change pages yourself.',
    includes: ['Theme setup and changes', 'Custom sections', 'Product and collection pages', 'Mobile shopping first', 'Speed and search basics'],
  },
  {
    id: 'custom-build',
    name: 'Custom Build',
    line: 'Websites and web apps written from scratch.',
    text: 'For when a theme or a page builder gets in the way. Mostly frontend, with a backend when the project needs one.',
    includes: ['React, Next.js, Vue and Astro', 'Web apps and dashboards', 'APIs, databases and logins', 'AI features', 'Light and dark themes'],
  },
  {
    id: 'immersive',
    name: 'Immersive',
    line: 'Websites people play with, not just scroll past.',
    text: 'Movement, 3D and touch, used to tell your story. This site is one of them.',
    includes: ['Scroll-driven stories', '3D models you can turn', 'Physics and drag', 'Sound', 'Lighter versions for phones'],
  },
]

export const serviceById = Object.fromEntries(services.map((s) => [s.id, s]))
