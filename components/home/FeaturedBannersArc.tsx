'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import gsap from 'gsap'
import { iniciarProgresoNavegacion } from '@/components/layout/NavigationProgress'

export interface FeaturedBannerItem {
  id: string
  imagenUrl: string
  descripcion?: string | null
  producto: { nombre: string; slug: string }
}

interface Props {
  items: FeaturedBannerItem[]
}

interface RingPanel {
  slotKey: string
  itemIndex: number
  item: FeaturedBannerItem
}

// Tiempo de espera tras soltar el carrusel antes de retomar el loop
// (se suma al delay de 1.6s del primer paso del loop → ~3.6s en total)
const AUTOPLAY_REANUDAR_MS = 2000

function modPositivo(n: number, len: number): number {
  return ((n % len) + len) % len
}

/**
 * Construye los paneles del anillo 3D.
 * Si hay pocos items (ej. 3), los repite en múltiplos para completar al menos 6 slots
 * y evitar huecos vacíos en la perspectiva del anillo.
 */
function construirPanelesAnillo(items: FeaturedBannerItem[]): RingPanel[] {
  const total = items.length
  if (total === 0) return []
  if (total === 1) {
    return [{ slotKey: `${items[0].id}-0`, itemIndex: 0, item: items[0] }]
  }

  const repeticiones = total >= 6 ? 1 : Math.ceil(6 / total)
  const paneles: RingPanel[] = []

  for (let r = 0; r < repeticiones; r++) {
    for (let i = 0; i < total; i++) {
      paneles.push({
        slotKey: `${items[i].id}-${r}-${i}`,
        itemIndex: i,
        item: items[i],
      })
    }
  }

  return paneles
}

export function FeaturedBannersArc({ items }: Props) {
  const router = useRouter()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const panelRefs = useRef<Array<HTMLDivElement | null>>([])

  const stateRef = useRef({ s: 0 })
  const targetSRef = useRef(0)
  const sizeRef = useRef({ w: 390, h: 330 })
  const reducedMotionRef = useRef(false)
  const pausedRef = useRef(false)
  const manualPausedRef = useRef(false)

  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const manualTweenRef = useRef<gsap.core.Tween | null>(null)
  const wheelTimerRef = useRef<number | null>(null)
  const resumeTimerRef = useRef<number | null>(null)

  const dragRef = useRef<{
    pointerId: number
    startX: number
    lastX: number
    totalMoveX: number
  } | null>(null)

  const [indiceActivo, setIndiceActivo] = useState(0)

  const total = items.length
  const paneles = useMemo(() => construirPanelesAnillo(items), [items])
  const ringCount = paneles.length

  const sincronizarIndiceActivo = useCallback(
    (sVal: number) => {
      if (total === 0) return
      const idx = modPositivo(Math.round(sVal), total)
      setIndiceActivo((prev) => (prev === idx ? prev : idx))
    },
    [total]
  )

  const aplicarGeometria = useCallback(() => {
    if (ringCount === 0) return
    const { w: W, h: H } = sizeRef.current
    if (W <= 0 || H <= 0) return

    const s = stateRef.current.s
    // Mantiene proporción 3:4 grande ajustada al alto del contenedor para evitar aire excesivo
    const cardW = Math.round(Math.min(0.6 * W, H * 0.72))
    const cardH = Math.round(cardW * (4 / 3))
    const stepRad = (2 * Math.PI) / ringCount

    for (let i = 0; i < ringCount; i++) {
      const el = panelRefs.current[i]
      if (!el) continue

      if (ringCount === 1) {
        el.style.width = `${cardW}px`
        el.style.height = `${cardH}px`
        el.style.transform = 'translate3d(-50%, -50%, 0)'
        el.style.zIndex = '1900'
        el.style.opacity = '1'
        el.style.filter = 'brightness(1)'
        el.style.pointerEvents = 'auto'
        continue
      }

      const a = (i - s) * stepRad
      const n = Math.cos(a)
      const sinA = Math.sin(a)

      const tx = 0.65 * W * sinA
      const ty = 0
      const tz = 0.55 * W * (n - 1)
      const rotY = 0.86 * sinA

      const opacity = Math.max(0, Math.min(1, (n + 0.1) * 3))
      const brightness = 0.52 + 0.48 * Math.max(0, n)
      const zIndex = Math.round(1000 + 900 * n)

      el.style.width = `${cardW}px`
      el.style.height = `${cardH}px`
      el.style.transform = `translate3d(-50%, -50%, 0) perspective(${1.05 * W}px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(2)}px) rotateY(${rotY.toFixed(4)}rad)`
      el.style.zIndex = String(zIndex)
      el.style.opacity = opacity.toFixed(3)
      el.style.filter = `brightness(${brightness.toFixed(3)})`
      el.style.pointerEvents = opacity > 0.15 ? 'auto' : 'none'
    }

    sincronizarIndiceActivo(s)
  }, [ringCount, sincronizarIndiceActivo])

  const crearTimelineLoop = useCallback(() => {
    timelineRef.current?.kill()
    timelineRef.current = null

    if (ringCount <= 1 || reducedMotionRef.current || pausedRef.current) return

    const baseS = Math.round(stateRef.current.s)
    stateRef.current.s = baseS
    targetSRef.current = baseS

    const tl = gsap.timeline({
      repeat: -1,
      onUpdate: aplicarGeometria,
    })

    // Avanza paso a paso por cada tarjeta del anillo con pausa breve y easing power3.inOut
    for (let step = 1; step <= ringCount; step++) {
      tl.to(stateRef.current, {
        s: baseS + step,
        duration: 1.15,
        ease: 'power3.inOut',
        delay: 1.6,
      })
    }

    tl.eventCallback('onRepeat', () => {
      stateRef.current.s = baseS
      targetSRef.current = baseS
    })

    timelineRef.current = tl
  }, [aplicarGeometria, ringCount])

  const cancelarReanudacion = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current)
      resumeTimerRef.current = null
    }
  }, [])

  const pausarAutoplay = useCallback(() => {
    cancelarReanudacion()
    pausedRef.current = true
    timelineRef.current?.pause()
  }, [cancelarReanudacion])

  const programarReanudacion = useCallback(() => {
    cancelarReanudacion()
    if (ringCount <= 1 || reducedMotionRef.current || manualPausedRef.current) return

    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null
      if (reducedMotionRef.current || manualPausedRef.current || dragRef.current) return
      pausedRef.current = false
      manualTweenRef.current?.kill()
      crearTimelineLoop()
    }, AUTOPLAY_REANUDAR_MS)
  }, [cancelarReanudacion, crearTimelineLoop, ringCount])

  const moverA = useCallback(
    (nuevoTargetS: number, snapFinal = false) => {
      if (ringCount <= 1) return

      targetSRef.current = nuevoTargetS
      manualTweenRef.current?.kill()

      if (reducedMotionRef.current) {
        stateRef.current.s = snapFinal ? Math.round(nuevoTargetS) : nuevoTargetS
        targetSRef.current = stateRef.current.s
        aplicarGeometria()
        return
      }

      manualTweenRef.current = gsap.to(stateRef.current, {
        s: snapFinal ? Math.round(nuevoTargetS) : nuevoTargetS,
        duration: 0.32,
        ease: snapFinal ? 'power3.inOut' : 'power3.out',
        onUpdate: aplicarGeometria,
        onComplete: () => {
          if (snapFinal) {
            targetSRef.current = Math.round(nuevoTargetS)
          }
        },
      })
    },
    [aplicarGeometria, ringCount]
  )

  // Preferencia de movimiento reducido
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reducedMotionRef.current = mq.matches
      if (mq.matches) {
        cancelarReanudacion()
        timelineRef.current?.kill()
        timelineRef.current = null
      } else if (!pausedRef.current && !manualPausedRef.current) {
        crearTimelineLoop()
      }
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [cancelarReanudacion, crearTimelineLoop])

  // Observar tamaño del contenedor y recalcular geometría 3D en resize
  useEffect(() => {
    const el = wrapperRef.current
    if (!el) return

    const actualizarTamano = () => {
      const rect = el.getBoundingClientRect()
      sizeRef.current = {
        w: Math.round(rect.width),
        h: Math.round(rect.height),
      }
      aplicarGeometria()
    }

    actualizarTamano()
    const ro = new ResizeObserver(actualizarTamano)
    ro.observe(el)
    return () => ro.disconnect()
  }, [aplicarGeometria])

  // Iniciar loop GSAP y limpiar timelines/timers al desmontar
  useEffect(() => {
    aplicarGeometria()
    crearTimelineLoop()

    return () => {
      timelineRef.current?.kill()
      manualTweenRef.current?.kill()
      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current)
      if (resumeTimerRef.current !== null) window.clearTimeout(resumeTimerRef.current)
    }
  }, [aplicarGeometria, crearTimelineLoop])

  // Wheel horizontal (trackpad) sin interferir con el scroll vertical de la página
  useEffect(() => {
    const stage = stageRef.current
    if (!stage || ringCount <= 1) return

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.deltaX === 0) return
      e.preventDefault()
      pausarAutoplay()

      const W = sizeRef.current.w || stage.clientWidth || 360
      let delta = e.deltaX
      if (e.deltaMode === 1) delta *= 16
      else if (e.deltaMode === 2) delta *= W

      const next = targetSRef.current + delta / 370
      moverA(next, false)

      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current)
      wheelTimerRef.current = window.setTimeout(() => {
        moverA(Math.round(targetSRef.current), true)
        programarReanudacion()
      }, 180)
    }

    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => stage.removeEventListener('wheel', onWheel)
  }, [moverA, pausarAutoplay, programarReanudacion, ringCount])

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || ringCount <= 1) return
    e.currentTarget.setPointerCapture(e.pointerId)
    pausarAutoplay()
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      totalMoveX: 0,
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return

    const dx = e.clientX - drag.lastX
    drag.lastX = e.clientX
    drag.totalMoveX += Math.abs(dx)

    const next = targetSRef.current - dx / 220
    moverA(next, false)
  }

  function finalizarArrastre(e: React.PointerEvent<HTMLDivElement>, permitirClick: boolean) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null

    if (permitirClick && drag.totalMoveX < 8 && total > 0) {
      const rect = e.currentTarget.getBoundingClientRect()
      const W = rect.width || sizeRef.current.w
      const H = rect.height || sizeRef.current.h
      const cardW = Math.min(0.6 * W, H * 0.72)
      const relX = e.clientX - rect.left - W / 2

      if (Math.abs(relX) <= cardW * 0.52) {
        const idx = modPositivo(Math.round(stateRef.current.s), total)
        const urlDestino = `/productos/${items[idx].producto.slug}`
        iniciarProgresoNavegacion(urlDestino)
        router.push(urlDestino)
        return
      }

      // Si tocó una tarjeta lateral que asoma, la centra
      moverA(Math.round(targetSRef.current) + (relX > 0 ? 1 : -1), true)
      programarReanudacion()
      return
    }

    moverA(Math.round(targetSRef.current), true)
    programarReanudacion()
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (total === 0) return

    if (e.key === 'ArrowRight') {
      e.preventDefault()
      pausarAutoplay()
      moverA(Math.round(targetSRef.current) + 1, true)
      programarReanudacion()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      pausarAutoplay()
      moverA(Math.round(targetSRef.current) - 1, true)
      programarReanudacion()
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (pausedRef.current || manualPausedRef.current) {
        manualPausedRef.current = false
        pausedRef.current = false
        cancelarReanudacion()
        crearTimelineLoop()
      } else {
        manualPausedRef.current = true
        pausarAutoplay()
      }
    }
  }

  function irAIndice(nuevoIdx: number) {
    if (total <= 1) return
    pausarAutoplay()
    const actualMod = modPositivo(Math.round(targetSRef.current), total)
    let delta = nuevoIdx - actualMod
    if (delta > total / 2) delta -= total
    if (delta < -total / 2) delta += total
    moverA(Math.round(targetSRef.current) + delta, true)
    programarReanudacion()
  }

  if (total === 0) return null

  const itemActivo = items[modPositivo(indiceActivo, total)]

  return (
    <div className="md:hidden">
      <div
        ref={wrapperRef}
        className="relative isolate z-0 -mx-4 h-[324px] overflow-hidden sm:h-[420px]"
      >
        <div
          ref={stageRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carrusel"
          aria-label="Productos destacados"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => finalizarArrastre(e, true)}
          onPointerCancel={(e) => finalizarArrastre(e, false)}
          onLostPointerCapture={(e) => finalizarArrastre(e, false)}
          onKeyDown={onKeyDown}
          className="relative h-full w-full touch-pan-y select-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
        >
          {paneles.map((panel, i) => (
            <div
              key={panel.slotKey}
              ref={(el) => {
                panelRefs.current[i] = el
              }}
              style={{
                left: '50%',
                top: '50%',
                transform: 'translate3d(-50%, -50%, 0)',
                willChange: 'transform, opacity, filter',
              }}
              className="absolute overflow-hidden bg-zinc-900"
            >
              <Image
                src={panel.item.imagenUrl}
                alt={panel.item.producto.nombre}
                fill
                sizes="260px"
                draggable={false}
                priority={i < 3}
                className="pointer-events-none object-cover"
              />
              {panel.item.descripcion && (
                <p className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 via-black/25 to-transparent p-3.5 pt-8 text-left font-mono text-xs leading-snug text-white sm:p-4 sm:text-sm">
                  {panel.item.descripcion}
                </p>
              )}
            </div>
          ))}
        </div>

        {itemActivo && (
          <span className="sr-only" aria-live="polite">
            {itemActivo.producto.nombre}
            {itemActivo.descripcion ? ` — ${itemActivo.descripcion}` : ''}
          </span>
        )}
      </div>

      {total > 1 && (
        <div
          role="group"
          aria-label="Elegir producto destacado"
          className="mt-2 flex items-center justify-center"
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => irAIndice(i)}
              aria-label={`Ver ${item.producto.nombre}`}
              aria-current={i === indiceActivo}
              className="px-[3px] py-2"
            >
              <span
                className={`block h-1.5 transition-all duration-300 ${
                  i === indiceActivo
                    ? 'w-5 bg-primary'
                    : 'w-1.5 bg-primary/30 hover:bg-primary/60'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
