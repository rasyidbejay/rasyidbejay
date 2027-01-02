// Title, description and structured data for every page. Used by the browser and by scripts/prerender.mjs,
// which also builds sitemap.xml from this list.
import { projects } from './projects.js'
import { services } from './services.js'
import { email, socials } from './profile.js'

export const SITE = 'https://www.rasyidbejay.com'
const NAME = 'Rashid Abdullah'
const person = { '@type': 'Person', '@id': `${SITE}/#rashid`, name: NAME, url: `${SITE}/` }

const crumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
})

export const pages = [
  {
    path: '/',
    image: '/og-room.jpg',
    title: `${NAME} | Web development, SEO and GEO in Kuala Lumpur`,
    description:
      'Rashid Abdullah builds WordPress, Shopify, custom and immersive websites, and gets them found on Google and in AI answers. Based in Kuala Lumpur, Malaysia.',
    data: [
      { '@type': 'WebSite', name: NAME, url: `${SITE}/` },
      {
        ...person,
        email: `mailto:${email}`,
        jobTitle: 'Web developer',
        address: { '@type': 'PostalAddress', addressLocality: 'Kuala Lumpur', addressCountry: 'MY' },
        knowsAbout: ['Web development', ...services.map((s) => s.name)],
        sameAs: socials.map((s) => s.href),
      },
    ],
  },
  {
    path: '/services',
    title: `Services | ${NAME}`,
    description: 'SEO and GEO, WordPress, Shopify, custom websites and web apps, and immersive websites. See what each one includes.',
    data: services.map((s) => ({
      '@type': 'Service',
      name: s.name,
      description: s.line,
      url: `${SITE}/services#${s.id}`,
      provider: person,
    })),
  },
  {
    path: '/projects',
    title: `Work | ${NAME}`,
    description: `Projects by Rashid Abdullah: ${projects.map((p) => p.name).join(', ')}.`,
    data: [
      {
        '@type': 'ItemList',
        itemListElement: projects.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.name,
          url: `${SITE}/projects/${p.id}`,
        })),
      },
    ],
  },
  ...projects.map((p) => ({
    path: `/projects/${p.id}`,
    title: `${p.title} | ${NAME}`,
    description: p.desc,
    image: p.image,
    data: [
      { '@type': 'CreativeWork', name: p.name, description: p.desc, image: SITE + p.image, creator: person, ...(p.live && { sameAs: p.live }) },
      crumbs(['Work', '/projects'], [p.name, `/projects/${p.id}`]),
    ],
  })),
  {
    path: '/about',
    title: `About | ${NAME}`,
    description: 'Rashid Abdullah is a web developer in Kuala Lumpur who also works on SEO and GEO. See the tools and certificates.',
    data: [{ '@type': 'ProfilePage', mainEntity: person }],
  },
  {
    path: '/contact',
    title: `Contact | ${NAME}`,
    description: 'Start a website, SEO or GEO project with Rashid Abdullah. Send a message or an email.',
    data: [{ '@type': 'ContactPage', url: `${SITE}/contact` }],
  },
]

export const notFound = { title: `Page not found | ${NAME}`, description: 'This page does not exist.' }
export const pageFor = (path) => pages.find((p) => p.path === path)
