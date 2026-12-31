'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import type { Imagen } from '@prisma/client'
import { useBloqueoScroll } from '@/hooks/useBloqueoScroll'

interface Props {
  imagenes: Imagen[]
  nombre: string
  indiceInicial: number
  onClose: () => void
  onChangeIndex?: (index: number) => void
}

const MIN_SCALE = 1
const MAX_SCALE = 3.5
const DOUBLE_TAP_SCALE = 2.2
const DOUBLE_TAP_MS = 280
const SWIPE_THRESHOLD = 50
const CLOSE_SWIPE_THRESHOLD = 95

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function distancia(a: React.Touch, b: React.Touch) {
  return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY)
}

export function ImageLightbox({
  imagenes,
  nombre,
  indiceInicial,
  onClose,
  onChangeIndex,
}: Props) {
  useBloqueoScroll(true)

  const total = imagenes.length
  const hayMultiples = total > 1

  const [indice, setIndice] = useState(() => clamp(indiceInicial, 0, Math.max(0, total - 1)))
  const [zoomed, setZoomed] = useState(false)

  const stageRef = useRef<HTMLDivElement>(null)
  const imgWrapRef = useRef<HTMLDivElement>(null)

  const transformRef = useRef({ scale: 1, x: 0, y: 0 })
  const lastTapRef = useRef<{ time: number; x: number; y: number }>({ time: 0, x: 0, y: 0 })
  const gestureRef = useRef<{
    mode: 'none' | 'pan' | 'swipe' | 'pinch'
    startX: number
    startY: number
    startTx: number
    startTy: number
    startScale: number
    startDist: number
    midX: number
    midY: number
    axis: 'none' | 'x' | 'y'
    moved: boolean
  }>({
    mode: 'none',
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    startScale: 1,
    startDist: 0,
    midX: 0,
    midY: 0,
    axis: 'none',
    moved: false,
  })
  const mouseDragRef = useRef<{
    active: boolean
    startX: number
    startY: number
    startTx: number
    startTy: number
  } | null>(null)

  const aplicarTransform = useCallback(
    (scale: number, x: number, y: number, animado = false) => {
      const wrap = imgWrapRef.current
      transformRef.current = { scale, x, y }
      if (wrap) {
        wrap.style.transition = animado
          ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
          : 'none'
        wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`
      }
      const estaConZoom = scale > 1.05
      setZoomed((prev) => (prev === estaConZoom ? prev : estaConZoom))
    },
    []
  )

  const limitarPan = useCallback((scale: number, x: number, y: number) => {
    const stage = stageRef.current
    if (!stage || scale <= 1) return { x: 0, y: 0 }
    const maxX = ((scale - 1) * stage.clientWidth) / 2
    const maxY = ((scale - 1) * stage.clientHeight) / 2
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    }
  }, [])

  const resetZoom = useCallback(
    (animado = true) => {
      aplicarTransform(1, 0, 0, animado)
    },
    [aplicarTransform]
  )

  const toggleZoomEnPunto = useCallback(
    (clientX?: number, clientY?: number) => {
      const { scale } = transformRef.current
      if (scale > 1.05) {
        resetZoom(true)
        return
      }

      const stage = stageRef.current
      if (!stage || clientX === undefined || clientY === undefined) {
        aplicarTransform(DOUBLE_TAP_SCALE, 0, 0, true)
        return
      }

      const rect = stage.getBoundingClientRect()
      const cx = clientX - (rect.left + rect.width / 2)
      const cy = clientY - (rect.top + rect.height / 2)
      const nextScale = DOUBLE_TAP_SCALE
      const pan = limitarPan(nextScale, -cx * (nextScale - 1), -cy * (nextScale - 1))
      aplicarTransform(nextScale, pan.x, pan.y, true)
    },
    [aplicarTransform, limitarPan, resetZoom]
  )

  const irA = useCallback(
    (nuevoIndice: number) => {
      const safe = ((nuevoIndice % total) + total) % total
      setIndice(safe)
      onChangeIndex?.(safe)
      aplicarTransform(1, 0, 0, false)
    },
    [total, onChangeIndex, aplicarTransform]
  )

  const anterior = useCallback(() => {
    if (!hayMultiples) return
    irA(indice - 1)
  }, [hayMultiples, indice, irA])

  const siguiente = useCallback(() => {
    if (!hayMultiples) return
    irA(indice + 1)
  }, [hayMultiples, indice, irA])

  // Atajos de teclado
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') anterior()
      else if (e.key === 'ArrowRight') siguiente()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, anterior, siguiente])

  // ── Gestos táctiles: pinch-to-zoom, doble tap, pan, swipe lateral y swipe abajo para cerrar ──
  function onTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    const g = gestureRef.current

    if (e.touches.length === 2) {
      const [t1, t2] = [e.touches[0], e.touches[1]]
      const stage = stageRef.current
      const rect = stage?.getBoundingClientRect()
      g.mode = 'pinch'
      g.moved = true
      g.startDist = Math.max(1, distancia(t1, t2))
      g.startScale = transformRef.current.scale
      g.startTx = transformRef.current.x
      g.startTy = transformRef.current.y
      g.midX = (t1.clientX + t2.clientX) / 2 - (rect ? rect.left + rect.width / 2 : 0)
      g.midY = (t1.clientY + t2.clientY) / 2 - (rect ? rect.top + rect.height / 2 : 0)
      return
    }

    if (e.touches.length === 1) {
      const t = e.touches[0]
      g.startX = t.clientX
      g.startY = t.clientY
      g.startTx = transformRef.current.x
      g.startTy = transformRef.current.y
      g.startScale = transformRef.current.scale
      g.axis = 'none'
      g.moved = false
      g.mode = transformRef.current.scale > 1.05 ? 'pan' : 'swipe'
    }
  }

  function onTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    const g = gestureRef.current

    if (g.mode === 'pinch' && e.touches.length === 2) {
      const [t1, t2] = [e.touches[0], e.touches[1]]
      const factor = distancia(t1, t2) / g.startDist
      const nextScale = clamp(g.startScale * factor, MIN_SCALE, MAX_SCALE)
      const ratio = nextScale / g.startScale
      const rawX = g.midX - (g.midX - g.startTx) * ratio
      const rawY = g.midY - (g.midY - g.startTy) * ratio
      const pan = limitarPan(nextScale, rawX, rawY)
      aplicarTransform(nextScale, pan.x, pan.y, false)
      return
    }

    if (e.touches.length !== 1) return
    const t = e.touches[0]
    const dx = t.clientX - g.startX
    const dy = t.clientY - g.startY

    if (!g.moved && Math.hypot(dx, dy) > 6) {
      g.moved = true
    }

    if (g.mode === 'pan') {
      const pan = limitarPan(transformRef.current.scale, g.startTx + dx, g.startTy + dy)
      aplicarTransform(transformRef.current.scale, pan.x, pan.y, false)
      return
    }

    if (g.mode === 'swipe' && g.moved) {
      if (g.axis === 'none') {
        g.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      }
      if (g.axis === 'x' && hayMultiples) {
        aplicarTransform(1, dx, 0, false)
      } else if (g.axis === 'y' && dy > 0) {
        aplicarTransform(1, 0, dy, false)
      }
    }
  }

  function onTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    const g = gestureRef.current

    // Al levantar un dedo después de un pellizco
    if (g.mode === 'pinch') {
      if (e.touches.length === 1) {
        const t = e.touches[0]
        g.mode = transformRef.current.scale > 1.05 ? 'pan' : 'none'
        g.startX = t.clientX
        g.startY = t.clientY
        g.startTx = transformRef.current.x
        g.startTy = transformRef.current.y
        return
      }
      g.mode = 'none'
      if (transformRef.current.scale < 1.06) {
        resetZoom(true)
      } else {
        const pan = limitarPan(
          transformRef.current.scale,
          transformRef.current.x,
          transformRef.current.y
        )
        aplicarTransform(transformRef.current.scale, pan.x, pan.y, true)
      }
      return
    }

    const touch = e.changedTouches[0]
    if (!g.moved && touch && e.touches.length === 0) {
      // Detectar doble tap
      const now = Date.now()
      const dt = now - lastTapRef.current.time
      const dist = Math.hypot(
        touch.clientX - lastTapRef.current.x,
        touch.clientY - lastTapRef.current.y
      )
      if (dt < DOUBLE_TAP_MS && dist < 32) {
        toggleZoomEnPunto(touch.clientX, touch.clientY)
        lastTapRef.current = { time: 0, x: 0, y: 0 }
      } else {
        lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY }
      }
      g.mode = 'none'
      return
    }

    if (g.mode === 'swipe' && touch) {
      const dx = touch.clientX - g.startX
      const dy = touch.clientY - g.startY

      if (g.axis === 'x' && hayMultiples && Math.abs(dx) > SWIPE_THRESHOLD) {
        if (dx < 0) siguiente()
        else anterior()
      } else if (g.axis === 'y' && dy > CLOSE_SWIPE_THRESHOLD) {
        onClose()
      } else {
        aplicarTransform(1, 0, 0, true)
      }
    }

    g.mode = 'none'
    g.axis = 'none'
  }

  // ── Controles con mouse en desktop ──
  function onWheel(e: React.WheelEvent<HTMLDivElement>) {
    const delta = e.deltaY < 0 ? 0.35 : -0.35
    const nextScale = clamp(transformRef.current.scale + delta, MIN_SCALE, MAX_SCALE)
    if (nextScale <= 1.02) {
      resetZoom(true)
      return
    }
    const stage = stageRef.current
    const rect = stage?.getBoundingClientRect()
    const cx = rect ? e.clientX - (rect.left + rect.width / 2) : 0
    const cy = rect ? e.clientY - (rect.top + rect.height / 2) : 0
    const ratio = nextScale / transformRef.current.scale
    const pan = limitarPan(
      nextScale,
      cx - (cx - transformRef.current.x) * ratio,
      cy - (cy - transformRef.current.y) * ratio
    )
    aplicarTransform(nextScale, pan.x, pan.y, false)
  }

  function onMouseDown(e: React.MouseEvent<HTMLDivElement>) {
    if (e.button !== 0 || transformRef.current.scale <= 1.05) return
    e.preventDefault()
    mouseDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTx: transformRef.current.x,
      startTy: transformRef.current.y,
    }
  }

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const d = mouseDragRef.current
    if (!d?.active) return
    const pan = limitarPan(
      transformRef.current.scale,
      d.startTx + (e.clientX - d.startX),
      d.startTy + (e.clientY - d.startY)
    )
    aplicarTransform(transformRef.current.scale, pan.x, pan.y, false)
  }

  function onMouseUp() {
    mouseDragRef.current = null
  }

  const actual = imagenes[indice]
  if (!actual || typeof document === 'undefined') return null

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Vista ampliada de ${nombre}`}
      data-lenis-prevent
      className="fixed inset-0 z-[70] flex flex-col bg-white"
    >
      {/* Barra superior */}
      <div className="relative z-20 flex shrink-0 items-center justify-between border-b border-primary/15 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
          {indice + 1} / {total}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleZoomEnPunto()}
            aria-label={zoomed ? 'Alejar imagen' : 'Acercar imagen'}
            className="flex h-10 w-10 items-center justify-center border border-primary/20 bg-white text-text transition-colors hover:border-primary hover:text-primary"
          >
            {zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar imagen"
            className="flex h-10 w-10 items-center justify-center border border-primary/20 bg-white text-text transition-colors hover:border-primary hover:bg-primary hover:text-white"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Área de imagen con zoom táctil */}
      <div
        ref={stageRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        onDoubleClick={(e) => toggleZoomEnPunto(e.clientX, e.clientY)}
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        className={`relative min-h-0 flex-1 overflow-hidden touch-none select-none bg-white ${
          zoomed ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
        }`}
      >
        <div
          ref={imgWrapRef}
          className="relative h-full w-full will-change-transform"
          style={{ transform: 'translate3d(0px, 0px, 0px) scale(1)' }}
        >
          <Image
            src={actual.url}
            alt={actual.alt ?? nombre}
            fill
            sizes="100vw"
            priority
            draggable={false}
            className="pointer-events-none object-contain p-3 sm:p-6"
          />
        </div>

        {/* Flechas laterales (solo desktop cuando no hay zoom) */}
        {hayMultiples && !zoomed && (
          <>
            <button
              type="button"
              onClick={anterior}
              aria-label="Imagen anterior"
              className="hidden sm:flex absolute left-4 top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center border border-primary/20 bg-white/90 text-text shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-white"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={siguiente}
              aria-label="Imagen siguiente"
              className="hidden sm:flex absolute right-4 top-1/2 z-20 h-11 w-11 -translate-y-1/2 items-center justify-center border border-primary/20 bg-white/90 text-text shadow-sm transition-colors hover:border-primary hover:bg-primary hover:text-white"
            >
              <ChevronRight size={20} />
            </button>
          </>
        )}
      </div>

      {/* Barra inferior: ayuda breve + miniaturas */}
      <div className="relative z-20 shrink-0 border-t border-primary/15 bg-white px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <p className="mb-2 text-center font-mono text-[11px] text-muted sm:hidden">
          {zoomed
            ? 'Arrastrá para recorrer · Doble toque para alejar'
            : 'Pellizcá o hacé doble toque para hacer zoom'}
        </p>

        {hayMultiples && (
          <div className="flex items-center justify-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {imagenes.map((img, i) => (
              <button
                key={img.id}
                type="button"
                onClick={() => irA(i)}
                aria-label={`Ver imagen ${i + 1}`}
                aria-current={i === indice}
                className={`relative h-12 w-12 shrink-0 border bg-white transition-colors ${
                  i === indice
                    ? 'border-primary ring-1 ring-primary'
                    : 'border-primary/20 opacity-65 hover:opacity-100'
                }`}
              >
                <Image
                  src={img.url}
                  alt={img.alt ?? `${nombre} ${i + 1}`}
                  fill
                  sizes="48px"
                  className="object-contain p-1"
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}
