import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'

import { watchInView } from '../lib/in-view'

/* Reveals content as it scrolls into view. The hidden state is applied only
   after mount, so a page without JS still shows everything. */

const HIDDEN: CSSProperties = {
  opacity: 0,
  transform: 'translateY(16px)',
  willChange: 'opacity, transform',
}

const SHOWN: CSSProperties = {
  opacity: 1,
  transform: 'none',
  willChange: 'auto',
  transition:
    'opacity 620ms cubic-bezier(0.22, 0.61, 0.36, 1), transform 620ms cubic-bezier(0.22, 0.61, 0.36, 1)',
}

export function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode
  delay?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'idle' | 'hidden' | 'shown'>('idle')

  /* Layout effect, not a passive one: the hidden state has to be in place for
     the first paint, otherwise the section flashes in and then fades. */
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setState('shown')
      return
    }

    setState('hidden')
    // Already on screen? watchInView fires straight away and this is a no-op.
    return watchInView(element, () => setState('shown'))
  }, [])

  const style: CSSProperties | undefined =
    state === 'idle'
      ? undefined
      : state === 'hidden'
        ? { ...HIDDEN, transition: 'none' }
        : { ...SHOWN, transitionDelay: delay ? `${delay}ms` : undefined }

  return (
    <div ref={ref} style={style} data-reveal-state={state} className={className}>
      {children}
    </div>
  )
}
