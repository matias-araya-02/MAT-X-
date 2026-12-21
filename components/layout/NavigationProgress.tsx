'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'

const EVENTO_INICIO = 'matx:nav-start'
const TIMEOUT_SEGURIDAD_MS = 10000

/**
 * Inicia manualmente la barra superior cuando una navegación usa `router.push(...)`.
 * Si `urlDestino` coincide con la ruta actual, no se muestra la barra para evitar que quede colgada.
 */
export function iniciarProgresoNavegacion(urlDestino?: string) {
  if (typeof window === 'undefined') return
  if (urlDestino) {
    try {
      const destino = new URL(urlDestino, window.location.href)
      if (
        destino.origin !== window.location.origin ||
        `${destino.pathname}${destino.search}` ===
          `${window.location.pathname}${window.location.search}`
      ) {
        return
      }
    } catch {
      /* si no parsea como URL se continúa igual */
    }
  }
  window.dispatchEvent(new CustomEvent(EVENTO_INICIO))
}

export function NavigationProgress() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const rutaActual = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`

  const [visible, setVisible] = useState(false)
  const [progreso, setProgreso] = useState(0)
  const [opacidad, setOpacidad] = useState(0)

  const activoRef = useRef(false)
  const progresoRef = useRef(0)
  const rutaPreviaRef = useRef(rutaActual)
  const rafRef = useRef<number | null>(null)
  const safetyTimerRef = useRef<number | null>(null)
  const hideTimerRef = useRef<number | null>(null)

  const limpiarTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current)
      safetyTimerRef.current = null
    }
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const completar = useCallback(() => {
    if (!activoRef.current) return
    activoRef.current = false
    limpiarTimers()

    progresoRef.current = 100
    setProgreso(100)

    hideTimerRef.current = window.setTimeout(() => {
      setOpacidad(0)
      hideTimerRef.current = window.setTimeout(() => {
        setVisible(false)
        progresoRef.current = 0
        setProgreso(0)
      }, 220)
    }, 120)
  }, [limpiarTimers])

  const iniciar = useCallback(() => {
    limpiarTimers()
    activoRef.current = true
    progresoRef.current = 16
    setProgreso(16)
    setOpacidad(1)
    setVisible(true)

    let ultimo = performance.now()
    const tick = (ahora: number) => {
      if (!activoRef.current) return
      const dt = Math.min(ahora - ultimo, 64)
      ultimo = ahora

      // Avanza rápido al inicio y frena asintóticamente cerca del 88%
      const restante = Math.max(0, 88 - progresoRef.current)
      const paso = Math.max(0.03, restante * (dt / 1000) * 1.45)
      progresoRef.current = Math.min(88, progresoRef.current + paso)
      setProgreso(progresoRef.current)

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    safetyTimerRef.current = window.setTimeout(completar, TIMEOUT_SEGURIDAD_MS)
  }, [completar, limpiarTimers])

  // Cuando cambia la ruta o query params, la navegación terminó
  useEffect(() => {
    if (rutaPreviaRef.current !== rutaActual) {
      rutaPreviaRef.current = rutaActual
      completar()
    }
  }, [rutaActual, completar])

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

      const target = e.target as Element | null
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null
      if (!anchor) return
      if (anchor.hasAttribute('download')) return
      if (anchor.target && anchor.target !== '_self') return

      const hrefAttr = anchor.getAttribute('href')
      if (
        !hrefAttr ||
        hrefAttr.startsWith('#') ||
        hrefAttr.startsWith('mailto:') ||
        hrefAttr.startsWith('tel:') ||
        hrefAttr.startsWith('javascript:')
      ) {
        return
      }

      try {
        const destino = new URL(anchor.href, window.location.href)
        if (destino.origin !== window.location.origin) return
        if (
          `${destino.pathname}${destino.search}` ===
          `${window.location.pathname}${window.location.search}`
        ) {
          return
        }
        iniciar()
      } catch {
        /* URL inválida: ignorar */
      }
    }

    const onPopState = () => {
      iniciar()
    }

    const onManualStart = () => {
      iniciar()
    }

    document.addEventListener('click', onClick, true)
    window.addEventListener('popstate', onPopState)
    window.addEventListener(EVENTO_INICIO, onManualStart)

    return () => {
      document.removeEventListener('click', onClick, true)
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener(EVENTO_INICIO, onManualStart)
      limpiarTimers()
    }
  }, [iniciar, limpiarTimers])

  if (!visible) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px] overflow-hidden bg-primary/15 transition-opacity duration-200"
      style={{ opacity: opacidad }}
    >
      <div
        className="h-full origin-left bg-[linear-gradient(90deg,#5B21B6_0%,#7C3AED_60%,#A78BFA_100%)] shadow-[0_0_8px_rgba(124,58,237,0.55)]"
        style={{ width: `${progreso}%` }}
      />
    </div>
  )
}
