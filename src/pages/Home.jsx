import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import { email } from '../data/profile'
import { services } from '../data/services'
import { usePageMeta } from '../hooks/usePageMeta'
import { scrollToY } from '../lib/lenis'
import { restingScroll } from '../world/config'

// The dot world loads in its own chunk so the text paints first.
const World = lazy(() => import('../world/World'))

// Follows the planet round to a section, slower the further it is
const flyTo = (e, id) => {
  e.preventDefault()
  const y = restingScroll(document.getElementById(id), window.matchMedia('(max-width: 760px)').matches)
  const screens = Math.abs(y - window.scrollY) / window.innerHeight
  scrollToY(y, { duration: Math.min(5, 1.4 + screens * 0.35) })
}

// Section ids are the camera stops in src/world/config.js. Keep the two in step.
export default function Home() {
  usePageMeta('/')

  return (
    <PageTransition>
      <Suspense fallback={null}>
        <World />
      </Suspense>

      <div className="home">
        <section className="home-sec home-hero" id="top">
          <p className="home-hero__line">Building small corners of the internet.</p>
          <h1 className="home-hero__name">
            Rashid <br />
            Abdullah
          </h1>
        </section>

        <section className="home-sec home-services" id="services">
          <h2 className="home-services__title">Pick one and fly there.</h2>
          <ul>
            {services.map(({ id, name }) => (
              <li key={id}>
                <a href={`#w-${id}`} onClick={(e) => flyTo(e, `w-${id}`)}>
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="home-sec" id="w-seo-geo">
          <h2 className="home-h2">SEO + GEO</h2>
          <p className="home-text">People see the design. Search engines and AI assistants read the code underneath. I work on both.</p>
          <Link className="home-btn home-btn--ghost" to="/services#seo-geo">
            See SEO + GEO
          </Link>
        </section>

        <section className="home-sec" id="w-wordpress">
          <h2 className="home-h2">WordPress</h2>
          <p className="home-text">Sites your team can edit without calling a developer.</p>
          <Link className="home-btn home-btn--ghost" to="/services#wordpress">
            See WordPress
          </Link>
        </section>

        <section className="home-sec" id="w-shopify">
          <h2 className="home-h2">Shopify</h2>
          <p className="home-text">Shops that are quick to browse and simple to buy from.</p>
          <Link className="home-btn home-btn--ghost" to="/services#shopify">
            See Shopify
          </Link>
        </section>

        <section className="home-sec" id="w-custom-build">
          <p className="home-tag">Custom Build</p>
          <h2 className="home-h2">rbnetwork.my</h2>
          <p className="home-text">A bilingual news and analysis site on SEO, AI search and web development.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/rbnetwork">
            See rbnetwork.my
          </Link>
        </section>

        <section className="home-sec" id="w-gist">
          <p className="home-tag">Custom Build</p>
          <h2 className="home-h2">Gist</h2>
          <p className="home-text">An AI meeting notetaker that answers questions and cites the exact second.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/gist">
            See Gist
          </Link>
        </section>

        <section className="home-sec" id="w-immersive">
          <p className="home-tag">Immersive</p>
          <h2 className="home-h2">The Snack Loft</h2>
          <p className="home-text">A website for a snack café, with stickers you can grab and throw.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/the-snack-loft">
            See The Snack Loft
          </Link>
        </section>

        <section className="home-sec" id="w-muay">
          <p className="home-tag">Immersive</p>
          <h2 className="home-h2">Muay Gear TH</h2>
          <p className="home-text">A shop for Muay Thai gear, with gloves you can turn in 3D.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/muay-gear-th">
            See Muay Gear TH
          </Link>
        </section>

        <section className="home-sec" id="about">
          <h2 className="home-h2">Fast websites, tuned for search.</h2>
          <p className="home-text">Kuala Lumpur, Malaysia. Clients in Malaysia and the UK.</p>
          <div className="home-actions">
            <Link className="home-btn home-btn--ghost" to="/projects">
              All work
            </Link>
            <Link className="home-btn home-btn--ghost" to="/about">
              About me
            </Link>
          </div>
        </section>

        <section className="home-sec home-contact" id="contact">
          <h2 className="home-h2">Let’s work together.</h2>
          <div className="home-actions">
            <a className="home-btn" href={`mailto:${email}`}>
              {email}
            </a>
            <Link className="home-btn home-btn--ghost" to="/contact">
              Start a project
            </Link>
          </div>
        </section>
      </div>
    </PageTransition>
  )
}
