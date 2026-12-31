'use client'

import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'

export type RevealVariant = 'fade-up' | 'fade-up-sm' | 'fade' | 'scale' | 'clip-up'

// true:  respeta "reducir movimiento" del sistema (muestra el contenido directo). Recomendado en producción.
// false: siempre anima, aunque el sistema tenga ese ajuste (útil para probar).
const RESPETAR_MOVIMIENTO_REDUCIDO = false

const DEFAULT_ROOT_MARGIN = '0px 0px -8% 0px'
const DEFAULT_THRESHOLD = 0.05

const DURACION_POR_VARIANTE: Record<RevealVariant, number> = {
  'fade-up': 620,
  'fade-up-sm': 520,
  fade: 600,
  scale: 740,
  'clip-up': 760,
}

const useIsoLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

function prefiereMovimientoReducido() {
  return (
    RESPETAR_MOVIMIENTO_REDUCIDO &&
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function leerMs(el: HTMLElement, prop: string, fallback: number): number {
  const raw = el.style.getPropertyValue(prop).trim()
  if (!raw) return fallback
  const n = parseFloat(raw)
  return Number.isFinite(n) ? n : fallback
}

function calcularFinMs(el: HTMLElement, esGrupo: boolean): number {
  if (!esGrupo) {
    const variante = (el.dataset.reveal as RevealVariant) || 'fade-up'
    const dur = leerMs(el, '--reveal-duration', DURACION_POR_VARIANTE[variante] ?? 620)
    const del = leerMs(el, '--reveal-delay', 0)
    return dur + del + 80
  }

  let max = 700
  el.querySelectorAll<HTMLElement>('[data-reveal-item]').forEach((item) => {
    const variante = (item.dataset.revealItem as RevealVariant) || 'fade-up'
    const dur = leerMs(item, '--reveal-duration', DURACION_POR_VARIANTE[variante] ?? 620)
    const del = leerMs(item, '--reveal-delay', 0)
    const total = dur + del + 80
    if (total > max) max = total
  })
  return max
}

function useRevealObserver(
  ref: React.RefObject<HTMLDivElement | null>,
  options: {
    esGrupo: boolean
    threshold: number
    rootMargin: string
  }
) {
  const { esGrupo, threshold, rootMargin } = options

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    const setEstado = (estado: 'hidden' | 'visible' | 'done') => {
      if (esGrupo) el.dataset.revealGroupState = estado
      else el.dataset.revealState = estado
    }

    if (prefiereMovimientoReducido() || typeof IntersectionObserver === 'undefined') {
      setEstado('done')
      return
    }

    let raf1 = 0
    let raf2 = 0
    let timer = 0
    let io: IntersectionObserver | null = null
    let revelado = false

    const revelar = () => {
      if (revelado) return
      revelado = true
      io?.disconnect()
      io = null
      setEstado('visible')
      const espera = calcularFinMs(el, esGrupo)
      timer = window.setTimeout(() => setEstado('done'), espera)
    }

    const rect = el.getBoundingClientRect()
    const vh = window.innerHeight || document.documentElement.clientHeight

    // Si ya quedó por arriba o ocupando gran parte de la pantalla al cargar, se muestra directo
    if (rect.bottom <= 0 || rect.top < vh * 0.2) {
      setEstado('done')
      return
    }

    setEstado('hidden')

    // Si asoma dentro del viewport al montar, anima en el próximo cuadro
    if (rect.top < vh) {
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(revelar)
      })
      return () => {
        cancelAnimationFrame(raf1)
        cancelAnimationFrame(raf2)
        window.clearTimeout(timer)
      }
    }

    io = new IntersectionObserver(
      (entradas) => {
        const entrada = entradas[entradas.length - 1]
        // También revela si un salto de anchor pasó de largo por encima de la sección
        if (entrada.isIntersecting || entrada.boundingClientRect.top < window.innerHeight) {
          revelar()
        }
      },
      { threshold, rootMargin }
    )
    io.observe(el)

    return () => {
      io?.disconnect()
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      window.clearTimeout(timer)
    }
  }, [esGrupo, threshold, rootMargin, ref])
}

function crearEstilo(variant: RevealVariant, delay: number, duration?: number, style?: CSSProperties) {
  return {
    ...style,
    '--reveal-duration': `${duration ?? DURACION_POR_VARIANTE[variant]}ms`,
    '--reveal-delay': `${delay}ms`,
  } as CSSProperties
}

interface ScrollRevealProps {
  children: ReactNode
  variant?: RevealVariant
  delay?: number
  duration?: number
  threshold?: number
  rootMargin?: string
  className?: string
  style?: CSSProperties
}

/**
 * Envuelve un bloque independiente y lo anima una sola vez al entrar en pantalla.
 * No oculta contenido en SSR ni si JS está deshabilitado.
 */
export function ScrollReveal({
  children,
  variant = 'fade-up',
  delay = 0,
  duration,
  threshold = DEFAULT_THRESHOLD,
  rootMargin = DEFAULT_ROOT_MARGIN,
  className,
  style,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null)
  useRevealObserver(ref, { esGrupo: false, threshold, rootMargin })

  return (
    <div
      ref={ref}
      data-reveal={variant}
      className={className}
      style={crearEstilo(variant, delay, duration, style)}
    >
      {children}
    </div>
  )
}

interface RevealGroupProps {
  children: ReactNode
  threshold?: number
  rootMargin?: string
  className?: string
  style?: CSSProperties
}

/**
 * Contenedor con un único IntersectionObserver que dispara en cascada
 * todos los <RevealItem /> que contiene cuando el grupo entra en pantalla.
 */
export function RevealGroup({
  children,
  threshold = DEFAULT_THRESHOLD,
  rootMargin = DEFAULT_ROOT_MARGIN,
  className,
  style,
}: RevealGroupProps) {
  const ref = useRef<HTMLDivElement>(null)
  useRevealObserver(ref, { esGrupo: true, threshold, rootMargin })

  return (
    <div ref={ref} data-reveal-group="" className={className} style={style}>
      {children}
    </div>
  )
}

interface RevealItemProps {
  children: ReactNode
  variant?: RevealVariant
  delay?: number
  duration?: number
  as?: 'div' | 'li'
  className?: string
  style?: CSSProperties
}

/**
 * Elemento hijo de <RevealGroup />. Se anima cuando su grupo entra en pantalla.
 */
export function RevealItem({
  children,
  variant = 'fade-up',
  delay = 0,
  duration,
  as = 'div',
  className,
  style,
}: RevealItemProps) {
  const Tag = as

  return (
    <Tag
      data-reveal-item={variant}
      className={className}
      style={crearEstilo(variant, delay, duration, style)}
    >
      {children}
    </Tag>
  )
}
