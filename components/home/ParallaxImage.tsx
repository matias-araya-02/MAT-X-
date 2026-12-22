'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import Image from 'next/image'

interface Props {
  src: string
  /** De 0 a 100: cuánto se mueve la imagen respecto del scroll */
  intensidad: number
}

// Si el sistema pide reducir movimiento, el efecto se mantiene pero con este porcentaje del recorrido
const FACTOR_MOVIMIENTO_REDUCIDO = 1

function soportaParallaxCss() {
  return (
    typeof CSS !== 'undefined' &&
    CSS.supports('animation-timeline: view()') &&
    CSS.supports('view-timeline-name: --x') &&
    CSS.supports('overflow: clip')
  )
}

export function ParallaxImage({ src, intensidad }: Props) {
  const seccionRef = useRef<HTMLDivElement>(null)
  const capaRef = useRef<HTMLDivElement>(null)

  // Fracción de la altura de la sección que la imagen puede desplazarse hacia cada lado (0 a 0.5)
  const recorrido = (Math.max(0, Math.min(100, intensidad)) / 100) * 0.5
  // Porcentaje relativo a la altura de la propia capa ((1 + 2 * recorrido) * H_seccion)
  const shiftPct = recorrido > 0 ? (recorrido / (1 + 2 * recorrido)) * 100 : 0

  useEffect(() => {
    const seccion = seccionRef.current
    const capa = capaRef.current
    if (!seccion || !capa || recorrido === 0) return

    const factor = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? FACTOR_MOVIMIENTO_REDUCIDO
      : 1

    // En navegadores modernos el parallax corre por CSS (animation-timeline: view()),
    // directamente en el hilo de composición y sin saltos al frenar el scroll en mobile.
    if (soportaParallaxCss()) {
      capa.style.setProperty('--parallax-shift', `${(shiftPct * factor).toFixed(4)}%`)
      return
    }

    // Fallback en JS para navegadores sin soporte de animation-timeline
    let frame = 0
    let ultimoProgreso: number | null = null
    let anchoViewport = window.innerWidth
    // Se conserva la altura para que el mostrar/ocultar la barra en mobile no genere saltos
    let altoViewport = window.innerHeight

    const actualizar = () => {
      frame = 0
      const rect = seccion.getBoundingClientRect()

      // -1 cuando la sección entra por abajo, 0 cuando está centrada, 1 cuando sale por arriba
      const centro = rect.top + rect.height / 2
      const progreso = Math.max(
        -1,
        Math.min(1, (altoViewport / 2 - centro) / (altoViewport / 2 + rect.height / 2))
      )

      if (ultimoProgreso === progreso) return
      ultimoProgreso = progreso

      capa.style.transform = `translate3d(0, ${(progreso * recorrido * factor * rect.height).toFixed(2)}px, 0)`
    }

    const pedirFrame = () => {
      if (!frame) frame = requestAnimationFrame(actualizar)
    }

    const onResize = () => {
      const nuevoAncho = window.innerWidth
      const nuevoAlto = window.innerHeight
      // Ignora cambios pequeños solo verticales (barra de direcciones en mobile)
      if (nuevoAncho !== anchoViewport || Math.abs(nuevoAlto - altoViewport) > 150) {
        anchoViewport = nuevoAncho
        altoViewport = nuevoAlto
        ultimoProgreso = null
        pedirFrame()
      }
    }

    actualizar()
    window.addEventListener('scroll', pedirFrame, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      window.removeEventListener('scroll', pedirFrame)
      window.removeEventListener('resize', onResize)
      if (frame) cancelAnimationFrame(frame)
      capa.style.transform = ''
    }
  }, [recorrido, shiftPct])

  return (
    <div ref={seccionRef} className="parallax-root parallax-clip absolute inset-0 overflow-hidden">
      {/* La capa es más alta que la sección para tener margen de movimiento */}
      <div
        ref={capaRef}
        className="parallax-layer absolute inset-x-0 will-change-transform"
        style={
          {
            top: `${-recorrido * 100}%`,
            height: `${(1 + 2 * recorrido) * 100}%`,
            '--parallax-shift': `${shiftPct.toFixed(4)}%`,
          } as CSSProperties
        }
      >
        <Image src={src} alt="" fill sizes="100vw" className="object-cover" />
      </div>
    </div>
  )
}