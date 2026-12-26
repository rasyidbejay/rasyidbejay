import { Link, useParams } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import SplitText from '../components/SplitText'
import Reveal from '../components/Reveal'
import Parallax from '../components/Parallax'
import Magnetic from '../components/Magnetic'
import CaseStudy from '../components/CaseStudy'
import { projects } from '../data/projects'
import { usePageMeta } from '../hooks/usePageMeta'
import NotFound from './NotFound'

export default function ProjectDetail() {
  const { id } = useParams()
  const index = projects.findIndex((p) => p.id === id)
  const project = projects[index]
  usePageMeta(`/projects/${id}`)

  if (!project) return <NotFound />

  const next = projects[(index + 1) % projects.length]

  const figures = project.caseStudy && <CaseStudy {...project.caseStudy} />

  return (
    <PageTransition>
      <section className="page-hero wrap">
        <Reveal trigger="load">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/projects">Work</Link>
            <span aria-hidden="true">/</span>
            <Link to={`/projects?type=${project.type}`}>{project.category}</Link>
          </nav>
        </Reveal>
        <SplitText as="h1" className="xl detail__name" text={project.name} trigger="load" />
        <Reveal as="p" trigger="load" delay={400} className="lead page-hero__sub">
          {project.desc}
        </Reveal>
        <Reveal trigger="load" delay={500} className="detail__actions">
          {project.live && (
            <Magnetic>
              <a className="btn" href={project.live} target="_blank" rel="noreferrer">
                Live site ↗
              </a>
            </Magnetic>
          )}
          {project.github && (
            <Magnetic>
              <a className="btn btn--ghost" href={project.github} target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
            </Magnetic>
          )}
        </Reveal>
      </section>

      <section className="wrap detail__meta">
        {[
          ['Role', project.role],
          ['Tags', project.tags.join(', ')],
          ['Built with', project.tools[0]],
        ].map(([label, value]) => (
          <Reveal key={label}>
            <p className="overline">{label}</p>
            <p className="detail__meta-v">{value}</p>
          </Reveal>
        ))}
      </section>

      {!project.picturesFirst && figures}

      <section className="wrap detail__media">
        {project.gallery ? (
          // Device mockups are shown whole: no parallax overscan, which would crop their edges.
          <div className="detail__shots">
            {[{ src: project.image, alt: project.imageAlt || `${project.name} on desktop and iPhone` }, ...project.gallery].map((g) => (
              <Reveal key={g.src}>
                <div className="shot">
                  <img src={g.src} alt={g.alt} loading="lazy" decoding="async" />
                </div>
              </Reveal>
            ))}
          </div>
        ) : (
          <Reveal>
            <Parallax className="detail__frame">
              {project.image ? (
                <img src={project.image} alt={`${project.name} preview`} decoding="async" />
              ) : (
                <div className="tile lg">{project.name}</div>
              )}
            </Parallax>
          </Reveal>
        )}
      </section>

      {project.picturesFirst && figures}

      <section className="wrap section detail__body">
        <Reveal>
          <p className="overline section__label">About this project</p>
          <p className="lead detail__about">{project.about}</p>
        </Reveal>
        <Reveal delay={120} className="detail__stack">
          <p className="overline">Stack and features</p>
          <ul className="tags">
            {project.tools.map((t) => (
              <li key={t} className="tag">
                {t}
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      <section className="wrap want">
        <Reveal as="p" className="lead">
          Want something like this?
        </Reveal>
        <Reveal delay={80} className="want__links">
          <Link className="btn" to={`/contact?service=${project.type}`}>
            Start a project
          </Link>
          <Link className="btn btn--ghost" to={`/services#${project.type}`}>
            {project.category} service
          </Link>
        </Reveal>
      </section>

      <Link to={`/projects/${next.id}`} className="next wrap" data-cursor="Next">
        <p className="overline">Next project</p>
        <span className="xl next__name">{next.name} →</span>
      </Link>
    </PageTransition>
  )
}
