import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageTransition from '../components/PageTransition'
import SplitText from '../components/SplitText'
import Reveal from '../components/Reveal'
import DotShape from '../components/DotShape'
import { services } from '../data/services'
import { projectsOfType } from '../data/projects'
import { scrollToY } from '../lib/lenis'
import { usePageMeta } from '../hooks/usePageMeta'

// One cloud of dots stays on screen and turns into a new shape for each service.
export default function Services() {
  const [active, setActive] = useState(services[0].id)
  const list = useRef(null)
  const { hash, key } = useLocation()
  usePageMeta('/services')

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-60% 0px -40% 0px' },
    )
    list.current.querySelectorAll('.service').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  // Links such as /services#shopify. Waits for the page change to finish scrolling to the top.
  useEffect(() => {
    if (!hash) return undefined
    const t = setTimeout(() => {
      const el = document.getElementById(hash.slice(1))
      if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(el).scrollMarginTop), { immediate: true })
    }, 80)
    return () => clearTimeout(t)
  }, [hash, key])

  return (
    <PageTransition>
      <section className="page-hero page-hero--short wrap">
        <h1 className="xl" aria-label="What I can do for you.">
          <SplitText text="What I can" trigger="load" />
          <SplitText text="do for you." trigger="load" delay={120} />
        </h1>
      </section>

      <div className="services">
        <div className="services__stage" aria-hidden="true">
          <DotShape shape={active} />
        </div>
        <div className="services__list" ref={list}>
          {services.map((s) => {
            const work = projectsOfType(s.id)
            return (
              <section key={s.id} id={s.id} className="service">
                <Reveal>
                  <h2 className="lg">{s.name}</h2>
                </Reveal>
                <Reveal as="p" delay={60} className="lead service__line">
                  {s.line}
                </Reveal>
                <Reveal as="p" delay={120} className="body service__text">
                  {s.text}
                </Reveal>
                <Reveal as="ul" delay={180} className="service__includes">
                  {s.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </Reveal>
                {work.length > 0 && (
                  <Reveal as="p" delay={220} className="service__work">
                    See it in{' '}
                    {work.map((p, i) => (
                      <span key={p.id}>
                        {i > 0 && (i === work.length - 1 ? ' and ' : ', ')}
                        <Link className="link" to={`/projects/${p.id}`}>
                          {p.name}
                        </Link>
                      </span>
                    ))}
                  </Reveal>
                )}
                <Reveal delay={260}>
                  <Link className="btn" to={`/contact?service=${s.id}`}>
                    Start a project
                  </Link>
                </Reveal>
              </section>
            )
          })}
        </div>
      </div>
    </PageTransition>
  )
}
