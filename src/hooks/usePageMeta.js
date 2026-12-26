import { useEffect } from 'react'
import { SITE, notFound, pageFor } from '../data/pages'

const set = (selector, name, value) => document.querySelector(selector)?.setAttribute(name, value)

// Keeps the title, description and canonical link in step when moving between pages.
export function usePageMeta(path) {
  useEffect(() => {
    const page = pageFor(path)
    const { title, description } = page || notFound
    document.title = title
    set('meta[name="description"]', 'content', description)
    set('link[rel="canonical"]', 'href', page ? SITE + path : `${SITE}/`)
  }, [path])
}
