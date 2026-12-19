import { createFileRoute } from '@tanstack/react-router'
import { getRequestUrl } from '@tanstack/react-start/server'

/* Built per request from the serving host, so every <loc> stays reachable
   wherever the app is deployed. Paths match the four public routes. */
const PAGES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/stage-event', changefreq: 'weekly', priority: '0.8' },
  { path: '/archive', changefreq: 'weekly', priority: '0.7' },
  { path: '/roster', changefreq: 'monthly', priority: '0.7' },
  { path: '/offers-board', changefreq: 'monthly', priority: '0.7' },
]

export const Route = createFileRoute('/sitemap.xml')({
  server: {
    handlers: {
      GET: () => {
        const { origin } = getRequestUrl({ xForwardedHost: true })

        const urls = PAGES.map(
          (page) =>
            `  <url>\n    <loc>${origin}${page.path}</loc>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`,
        ).join('\n')

        const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`

        return new Response(body, {
          headers: {
            'content-type': 'application/xml; charset=utf-8',
            'cache-control': 'public, max-age=600',
          },
        })
      },
    },
  },
})
