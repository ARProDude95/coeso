/* One throttled scroll listener shared by every element that animates in.
   Scroll events are more dependable than IntersectionObserver callbacks in
   embedded/background views, and there are only a handful of watchers. */

type Watcher = { element: Element; show: () => void }

const watchers = new Set<Watcher>()
let bound = false
let frame = 0

function check() {
  frame = 0
  /* Fall back to a sane height if the view reports none (prerender, hidden tab). */
  const height = window.innerHeight || document.documentElement.clientHeight || 800
  const limit = height * 0.9
  for (const watcher of watchers) {
    const rect = watcher.element.getBoundingClientRect()
    /* Also true for content the visitor jumped past (anchor links, End key),
       so nothing stays invisible above the fold. */
    if (rect.top < limit) {
      watchers.delete(watcher)
      watcher.show()
    }
  }
  if (!watchers.size) unbind()
}

/* Coalesced to one check per frame: a time-based throttle can skip the frame
   an element enters on, which shows up as a reveal firing a beat late. */
function onScroll() {
  if (frame) return
  frame = requestAnimationFrame(check)
}

function bind() {
  if (bound) return
  bound = true
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  /* Re-check once the layout settles (fonts and images shift sections). */
  window.setTimeout(check, 350)
}

function unbind() {
  if (!bound) return
  bound = false
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (frame) cancelAnimationFrame(frame)
  frame = 0
}

/** Calls `show` once, when the element first enters the viewport. */
export function watchInView(element: Element, show: () => void) {
  const watcher: Watcher = { element, show }
  watchers.add(watcher)
  bind()
  check()

  return () => {
    watchers.delete(watcher)
    if (!watchers.size) unbind()
  }
}
