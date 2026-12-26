import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import SplitText from '../components/SplitText'
import Reveal from '../components/Reveal'
import WorkList from '../components/WorkList'
import DotShape from '../components/DotShape'
import { projects, projectsOfType } from '../data/projects'
import { services, serviceById } from '../data/services'
import { usePageMeta } from '../hooks/usePageMeta'

export default function Projects() {
  const [params] = useSearchParams()
  const service = serviceById[params.get('type')]
  const items = service ? projectsOfType(service.id) : projects
  const filters = useRef(null)
  usePageMeta('/projects')

  // On phones the filters scroll sideways, so bring the chosen one into view
  useEffect(() => {
    const row = filters.current
    const chosen = row.querySelector('[aria-current]')
    row.scrollTo({ left: chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2, behavior: 'smooth' })
  }, [service])

  return (
    <PageTransition>
      <section className="page-hero page-hero--short wrap">
        <h1 className="xl" aria-label="Things I make.">
          <SplitText text="Things" trigger="load" />
          <SplitText text="I make." trigger="load" delay={120} />
        </h1>
      </section>

      <section className="wrap section section--tight">
        <Reveal trigger="load" delay={300}>
          <nav ref={filters} className="filters" aria-label="Filter work by type">
            {[{ id: '', name: 'All' }, ...services].map(({ id, name }) => (
              <Link
                key={name}
                to={id ? `/projects?type=${id}` : '/projects'}
                className="filter"
                aria-current={(service?.id || '') === id ? 'true' : undefined}
                preventScrollReset
              >
                {name}
              </Link>
            ))}
          </nav>
        </Reveal>

        {items.length > 0 ? (
          <WorkList key={service?.id || 'all'} items={items} />
        ) : (
          <div className="work-empty">
            <DotShape shape={service.id} className="work-empty__shape" />
            <div>
              <h2 className="md">No {service.name} projects to show yet.</h2>
              <p className="body">I do take on this work. See what is included, or tell me about yours.</p>
              <div className="detail__actions">
                <Link className="btn" to={`/contact?service=${service.id}`}>
                  Start a project
                </Link>
                <Link className="btn btn--ghost" to={`/services#${service.id}`}>
                  See what is included
                </Link>
              </div>
            </div>
          </div>
        )}
      </section>
    </PageTransition>
  )
}
