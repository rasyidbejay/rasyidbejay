import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import { email } from '../data/profile'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// The dot world loads in its own chunk so the text paints first.
const World = lazy(() => import('../world/World'))

// Section ids are the camera stops in src/world/config.js. Keep the two in step.
export default function Home() {
  useDocumentTitle('')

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

        <section className="home-sec" id="work">
          <h2 className="home-h2">Things I make.</h2>
        </section>

        <section className="home-sec" id="w-rbnetwork">
          <h3 className="home-h2">rbnetwork.my</h3>
          <p className="home-text">A bilingual news and analysis site on SEO, AI search and web development.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/rbnetwork">
            See rbnetwork.my
          </Link>
        </section>

        <section className="home-sec" id="w-gist">
          <h3 className="home-h2">Gist</h3>
          <p className="home-text">An AI meeting notetaker that answers questions and cites the exact second.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/gist">
            See Gist
          </Link>
        </section>

        <section className="home-sec" id="w-snack">
          <h3 className="home-h2">The Snack Loft</h3>
          <p className="home-text">An immersive website for a snack café, with stickers you can grab and throw.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/the-snack-loft">
            See The Snack Loft
          </Link>
        </section>

        <section className="home-sec" id="w-muay">
          <h3 className="home-h2">Muay Gear TH</h3>
          <p className="home-text">An immersive website for Muay Thai gear, with gloves you can turn in 3D.</p>
          <Link className="home-btn home-btn--ghost" to="/projects/muay-gear-th">
            See Muay Gear TH
          </Link>
        </section>

        <section className="home-sec" id="readers">
          <h2 className="home-h2">Every page has two readers.</h2>
          <p className="home-text">People see the design.</p>
        </section>

        <section className="home-sec" id="machines">
          <h2 className="home-h2">Machines read the code.</h2>
          <p className="home-text">Search engines and AI assistants read what’s underneath. I build for both.</p>
        </section>

        <section className="home-sec" id="about">
          <h2 className="home-h2">Fast websites, tuned for search.</h2>
          <p className="home-text">Kuala Lumpur, Malaysia. Clients in Malaysia and the UK.</p>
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
