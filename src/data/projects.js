import { serviceById } from './services.js'

// Single source of truth for Work. `type` is a service id from services.js and decides the filter
// a project sits under. `tags` are extra labels, such as Backend, that do not get their own filter.
const list = [
  {
    id: 'rbnetwork-seo',
    type: 'seo-geo',
    tags: ['Own product', 'SEO', 'GEO', 'Two languages'],
    name: 'rbnetwork.my in search',
    subtitle: 'The first two months of a new site on Google',
    title: 'rbnetwork.my in search',
    role: 'SEO, writing and build',
    desc: 'How a brand new site in English and Bahasa Melayu reached 812 Google impressions in its first two months.',
    about:
      'rbnetwork.my is my own site about SEO, AI search and web development, so I run it the way I would run a client site. Every article is written in English and in Malay, and each version has its own page. The early lesson is useful for any Malaysian business: on both articles I compared, the Malay page ranked higher than the English one. Across the whole site, though, Malay pages were shown about a quarter as often.',
    tools: ['Astro', 'Google Search Console', 'Structured data', 'English + Bahasa Melayu', 'Hreflang', 'RSS'],
    live: 'https://rbnetwork.my',
    github: null,
    image: '/rbnetwork-seo.webp',
    imageAlt: 'rbnetwork.my home page with the headline Search is being rewritten beside a 3D Earth',
    gallery: [
      { src: '/rbnetwork-seo-en.webp', alt: 'The Malay SEO guide in English on rbnetwork.my' },
      { src: '/rbnetwork-seo-ms.webp', alt: 'The same guide in Bahasa Melayu on its own page' },
    ],
    caseStudy: {
      stats: [
        { value: '812', label: 'Google impressions', note: '15 October to 14 December 2026' },
        { value: '9', label: 'Google clicks', note: 'Same period, all on English pages' },
        { value: '55', label: 'Pages shown in Google', note: '29 in English, 26 in Malay' },
        { value: '1 day', label: 'From launch to first impression', note: 'Live 16 October, in Google 17 October' },
      ],
      steps: {
        title: 'How it went',
        items: [
          { when: '16 October 2026', text: 'The site goes live and is added to Search Console.' },
          { when: '17 October', text: 'Google starts showing its pages in search results.' },
          { when: '23 October', text: 'The first article is published, in English and Malay.' },
          { when: '14 December', text: 'Google counts 5 clicks in the past 28 days.' },
          { when: '22 December', text: 'Article number 24 is published.' },
        ],
      },
      compare: {
        title: 'Malay ranked higher, English was seen more',
        note: 'For average position, a lower number is better. Positions are for two articles that exist in both languages.',
        before: 'English',
        after: 'Malay',
        rows: [
          { label: 'Impressions', before: '641', after: '171' },
          { label: 'Clicks', before: '9', after: '0' },
          { label: 'Average position, spam update article', before: '24.7', after: '12.6' },
          { label: 'Average position, AI-built website article', before: '59.6', after: '15.2' },
        ],
      },
      chart: {
        title: 'Articles published',
        note: 'Each article counts once and has an English and a Malay page. October starts on the 23rd and December runs to the 22nd.',
        bars: [
          { label: 'October', value: 11 },
          { label: 'November', value: 9 },
          { label: 'December', value: 4 },
        ],
      },
      done: {
        title: 'What I set up',
        items: [
          { name: 'Two languages', text: 'All 62 pages in the sitemap link to their English or Malay twin with hreflang.' },
          { name: 'Clean indexing', text: 'All 62 load without a redirect, and each has a canonical link, a description and one main heading.' },
          { name: 'Structured data', text: 'All 48 article pages carry article and breadcrumb data. 44 of them also carry their questions and answers.' },
          { name: 'Ready for AI answers', text: 'Articles open with a short summary, answer real questions and list their sources. AI crawlers are allowed in.' },
        ],
      },
      limits: {
        title: 'What this does not show yet',
        items: [
          'Two months is early, and 9 clicks is a small number. One small site is an example, not a rule.',
          'I have not measured how often AI assistants mention or link to the site.',
          'The site has no link strength yet. Its Ahrefs Domain Rating was 0 on 26 December 2026.',
        ],
      },
      source:
        'Search figures: Google Search Console, 15 October to 14 December 2026. Page checks: every page in the sitemap, 26 December 2026.',
    },
  },
  {
    id: 'portfolio-seo',
    type: 'seo-geo',
    tags: ['Own product', 'Frontend'],
    name: 'This portfolio',
    subtitle: 'Its own SEO, before and after',
    title: 'SEO case study: this portfolio, before and after',
    role: 'SEO, GEO and build',
    desc: 'The old version of this site looked blank to any crawler that does not run scripts. The new one is readable on every page.',
    about:
      'A React site often sends an almost empty page, then fills it in with scripts. Google can run those scripts. Many AI crawlers, including the ones from OpenAI, Anthropic and Perplexity, do not. So I changed how this site is built: every page is now written out in full before anyone asks for it.',
    tools: ['React', 'Pre-built HTML pages', 'JSON-LD structured data', 'XML sitemap', 'Vercel'],
    live: null,
    github: 'https://github.com/rasyidbejay/rasyidbejay/commit/e4ddb00',
    image: '/portfolio-seo.webp',
    imageAlt: 'The Snack Loft page of this site with scripts turned off. Before: blank, 0 words. After: readable, 200 words.',
    gallery: [],
    picturesFirst: true,
    caseStudy: {
      compare: {
        title: 'What a crawler gets without running scripts',
        rows: [
          { label: 'Words it can read', before: '0', after: '1,784 across 9 pages' },
          { label: 'Page titles', before: '1, the same on every page', after: '9, one per page' },
          { label: 'Descriptions', before: '1, the same on every page', after: '9, one per page' },
          { label: 'Main headings', before: 'None', after: 'One on every page' },
          { label: 'Structured data', before: 'None', after: 'On all 9 pages' },
          { label: 'Canonical links', before: 'None', after: 'On all 9 pages' },
          { label: 'Link preview tags', before: 'None', after: 'On all 9 pages' },
          { label: 'Sitemap', before: 'None', after: 'Lists all 9 pages' },
          { label: 'robots.txt', before: 'None', after: 'Yes, and points to the sitemap' },
          { label: 'A wrong address', before: 'Says 200 OK', after: 'Says 404 not found' },
        ],
      },
      done: {
        title: 'What I changed',
        items: [
          { name: 'Full pages', text: 'The build writes one complete HTML file per page.' },
          { name: 'One source', text: 'Titles, descriptions, structured data and the sitemap all come from one list, so they stay in step.' },
          { name: 'Real errors', text: 'A wrong address now gets a proper not found page that search engines are told to skip.' },
          { name: 'Services page', text: 'A new page that says what I do in plain text.' },
        ],
      },
      limits: {
        title: 'What this does not show yet',
        items: [
          'There are no traffic or ranking results. The new version went live on 26 December 2026.',
          'With scripts running, the old pages did show their text, and most had their own title. The gap was for crawlers that do not run scripts.',
          'The Services page is new, so its 320 words had no old version to compare with.',
        ],
      },
      source: 'Measured on 26 December 2026 by building both versions from the code and opening every page with scripts turned off.',
    },
  },
  {
    id: 'rbnetwork',
    type: 'custom-build',
    tags: ['Own product', 'SEO'],
    name: 'rbnetwork.my',
    subtitle: 'News and analysis on search and the web',
    title: 'rbnetwork.my',
    role: 'Built and run',
    desc: 'A bilingual news and analysis site on SEO, AI search and web development, in English and Bahasa Melayu.',
    about:
      'rbnetwork.my covers SEO, AI search and web development for people who do this work every day. Articles are published in English and Bahasa Melayu, each one labelled as reporting or interpretation, linked to its original sources, and dated when published and updated.',
    tools: ['Astro', 'English + Bahasa Melayu', 'RSS', 'Light and dark themes'],
    live: 'https://rbnetwork.my',
    github: null,
    image: '/rbnetwork.webp',
  },
  {
    id: 'gist',
    type: 'custom-build',
    tags: ['Own product', 'Frontend', 'Backend'],
    name: 'Gist',
    subtitle: 'The gist of every meeting',
    title: 'Gist',
    role: 'Designed and built',
    desc: 'An AI meeting notetaker. It records or joins your calls, writes the notes, and lets an agent answer questions across every meeting with citations that jump to the exact second.',
    about:
      'Gist turns meetings into transcripts, summaries, decisions and action items. You can record in the browser, upload a file, send a bot into a live Zoom, Meet or Teams call, or use my Chrome extension to capture a meeting tab and your microphone. An agent then answers questions across all your meetings, cites the exact moment in the recording, and writes Word, Excel and PowerPoint files from them. Teams share a workspace, and one workspace can never read another\'s data: an 83-check adversarial test suite attacks every route to prove it. Jobs run on a crash-safe Postgres queue, and the agent is contained, with human approval for anything risky and a spending cap on every chat.',
    tools: [
      'Next.js 16',
      'TypeScript',
      'Postgres',
      'AI agent with citations',
      'Chrome extension',
      'Whisper + Claude',
      'Multi-tenant security',
      'Light and dark themes',
    ],
    live: null,
    github: null,
    image: '/gist.webp',
    thumb: '/gist-thumb.webp',
    gallery: [
      { src: '/gist-phones.webp', alt: 'Gist on three iPhones: files, meeting notes in light mode, and the agent chat' },
      { src: '/gist-themes.webp', alt: 'Gist dashboard in light mode behind the agent chat in dark mode' },
      { src: '/gist-laptop.webp', alt: 'Gist agent chat on a laptop next to the chat list on an iPhone' },
    ],
  },
  {
    id: 'the-snack-loft',
    type: 'immersive',
    tags: ['Frontend'],
    name: 'The Snack Loft',
    subtitle: 'A playful site for a snack café',
    title: 'The Snack Loft',
    role: 'Designed and built',
    desc: 'A playful website for a snack café and snack shop in Bangsar, Kuala Lumpur. Grab the snack stickers and throw them, then climb the stairs as you scroll.',
    about:
      'The shop is upstairs, so the whole site is built around climbing up to the Loft. Snack stickers fall into a pile you can push, drag and throw. Kip, a chip-bag mascot, hops up three floors as you scroll, and the bestseller shelf slides sideways. Pick a snack box size and it fills up with real physics. On phones, tilting the screen moves the pile. It uses no WebGL or video, so it stays light.',
    tools: ['Astro', 'GSAP ScrollTrigger', 'Matter.js physics', 'Lenis smooth scroll', 'Phone tilt', 'WhatsApp enquiries'],
    live: 'https://the-snack-loft.netlify.app',
    github: null,
    image: '/snack-loft.webp',
    imageAlt: 'The Snack Loft home page with a pile of snack stickers under the headline',
    gallery: [
      { src: '/snack-loft-stairs.webp', alt: 'Kip the mascot at the top of the stairs beside a neon sign' },
      { src: '/snack-loft-builder.webp', alt: 'Snack box builder with a Classic box full of snacks' },
      { src: '/snack-loft-menu.webp', alt: 'Snack menu with filters and search' },
    ],
  },
  {
    id: 'muay-gear-th',
    type: 'immersive',
    tags: ['Frontend', '3D'],
    name: 'Muay Gear TH',
    subtitle: 'A scroll-driven shop for Muay Thai gear',
    title: 'Muay Gear TH',
    role: 'Designed and built',
    desc: 'A scroll-driven shop for hand-made Muay Thai gear from Bangkok, with ring ropes that react to your cursor and gloves you can turn in 3D.',
    about:
      'The site tells the story of how the gear is made, then helps people buy the right size. Ring ropes on the home page move with your cursor or finger. Gloves and shin guards are 3D models you can turn and recolour. A size helper suggests glove weight, shin guard size and wrap length, and gyms can work out a wholesale estimate as they go. The front end is complete. Checkout is not connected yet.',
    tools: ['Three.js', 'GSAP ScrollTrigger', 'Canvas rope physics', 'Lenis smooth scroll', 'Size helper', 'Wholesale estimator'],
    live: 'https://muay-gear-th.netlify.app',
    github: null,
    image: '/muay-gear.webp',
    imageAlt: 'Muay Gear TH home page with red, white and blue ring ropes across the screen',
    gallery: [
      { src: '/muay-gear-product.webp', alt: 'Product page with a red training glove in 3D' },
      { src: '/muay-gear-story.webp', alt: 'Workshop story page with a large headline' },
      { src: '/muay-gear-size.webp', alt: 'Size guide with sliders for weight and height' },
    ],
  },
]

export const projects = list.map((p) => ({ ...p, category: serviceById[p.type].name }))

export const projectsOfType = (type) => projects.filter((p) => p.type === type)
