import { createIsomorphicFn } from '@tanstack/react-start'

/* Absolute URLs for canonical/Open Graph tags.

   The host is never hard-coded: on the server it comes from the request that
   actually arrived (coeso.biz, coeso-community.whop.site, a preview host,
   localhost), including the forwarded host/proto Whop's proxy sets; in the
   browser it follows window.location. The constant below is only a last
   resort for a server render with no request context at all. */
const FALLBACK_ORIGIN = 'https://coeso.biz'

const currentOrigin = createIsomorphicFn()
  .server(async () => {
    const { getRequestUrl } = await import('@tanstack/react-start/server')
    try {
      return getRequestUrl({ xForwardedHost: true }).origin
    } catch {
      return FALLBACK_ORIGIN
    }
  })
  .client(async () => window.location.origin)

/** Absolute URL for a site-relative path, e.g. `/roster`. */
export async function absoluteUrl(path: string) {
  if (/^https?:\/\//.test(path)) return path
  const origin = await currentOrigin()
  return `${origin}${path}`
}

/**
 * Head block for one route: canonical link, og:url, and the Open Graph /
 * Twitter pair. Every page gets one canonical, always on the live host.
 */
export async function pageHead({
  path,
  title,
  description,
  image = '/og.png',
  imageAlt = 'Coeso — the fastest-growing Discord community for agency builders',
}: {
  path: string
  title: string
  description: string
  image?: string
  imageAlt?: string
}) {
  const [url, imageUrl] = await Promise.all([
    absoluteUrl(path),
    absoluteUrl(image),
  ])

  return {
    links: [{ rel: 'canonical', href: url }],
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Coeso' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: imageUrl },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: imageAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: imageUrl },
      { name: 'twitter:image:alt', content: imageAlt },
    ],
  }
}
