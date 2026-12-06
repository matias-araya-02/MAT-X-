'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

// En false activa Lenis siempre. En true respeta "reducir movimiento" del sistema.
const RESPETAR_MOVIMIENTO_REDUCIDO = false

export function SmoothScroll() {
  useEffect(() => {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (RESPETAR_MOVIMIENTO_REDUCIDO && reducido) return

    const lenis = new Lenis({
      lerp: 0.07,          // más bajo = más inercia y suavidad (0.05–0.1)
      wheelMultiplier: 0.9, // sensibilidad de la rueda
      smoothWheel: true,
      touchMultiplier: 1.5,
    })

    let rafId = requestAnimationFrame(function raf(time) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    })

      // ScrollLink usa esta instancia para los anchors
      ; (window as unknown as { __lenis?: Lenis }).__lenis = lenis

    return () => {
      cancelAnimationFrame(rafId)
      lenis.destroy()
      delete (window as unknown as { __lenis?: Lenis }).__lenis
    }
  }, [])

  return null
}