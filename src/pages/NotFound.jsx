import { Link } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import { usePageMeta } from '../hooks/usePageMeta'

export default function NotFound() {
  usePageMeta('/404')

  return (
    <PageTransition>
      <section className="page-hero wrap">
        <h1 className="xl">Page not found.</h1>
        <p className="lead page-hero__sub">The link may be old, or the page has moved.</p>
        <p className="detail__actions">
          <Link to="/projects" className="btn">
            See my work
          </Link>
          <Link to="/" reloadDocument className="btn btn--ghost">
            Go home
          </Link>
        </p>
      </section>
    </PageTransition>
  )
}
