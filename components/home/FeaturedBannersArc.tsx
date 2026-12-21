'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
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

const MAX_DPR = 2
const SETTLE_EPSILON = 0.00035
const CULL_RADIANS = 1.3
const SLICE_OVERLAP_PX = 0.45

function modPositivo(n: number, len: number): number {
  return ((n % len) + len) % len
}

/**
 * Crea un canvas offscreen (2x) por banner con recorte centrado 3:4 y la descripción opcional,
 * para que texto e imagen se curven juntos dentro de la cinta 2D.
 */
function construirBufferTarjeta(
  img: HTMLImageElement,
  descripcion: string | null | undefined,
  ratioCard: number,
  fontFamily: string
): HTMLCanvasElement {
  const bufW = 640
  const bufH = Math.round(bufW / ratioCard)
  const canvas = document.createElement('canvas')
  canvas.width = bufW
  canvas.height = bufH
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  // Fondo neutro oscuro por si la imagen tarda o tiene bordes
  ctx.fillStyle = '#18181b'
  ctx.fillRect(0, 0, bufW, bufH)

  // Center-crop de la fuente al aspect ratio exacto de la card
  const natW = img.naturalWidth || bufW
  const natH = img.naturalHeight || bufH
  const natRatio = natW / natH

  let sx = 0
  let sy = 0
  let sw = natW
  let sh = natH

  if (natRatio > ratioCard) {
    sw = natH * ratioCard
    sx = (natW - sw) / 2
  } else if (natRatio < ratioCard) {
    sh = natW / ratioCard
    sy = (natH - sh) / 2
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, bufW, bufH)

  const texto = descripcion?.trim()
  if (texto) {
    ctx.save()
    ctx.font = `500 26px ${fontFamily}`
    ctx.fillStyle = '#ffffff'
    ctx.textBaseline = 'bottom'
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)'
    ctx.shadowBlur = 10

    const padX = 28
    const padY = 26
    const maxW = bufW - padX * 2
    const palabras = texto.split(/\s+/)
    const lineas: string[] = []
    let actual = ''

    for (const p of palabras) {
      const prueba = actual ? `${actual} ${p}` : p
      if (ctx.measureText(prueba).width > maxW && actual) {
        lineas.push(actual)
        actual = p
      } else {
        actual = prueba
      }
    }
    if (actual) lineas.push(actual)

    const lineHeight = 32
    const inicioY = bufH - padY - (lineas.length - 1) * lineHeight
    lineas.forEach((linea, idx) => {
      ctx.fillText(linea, padX, inicioY + idx * lineHeight)
    })
    ctx.restore()
  }

  return canvas
}

export function FeaturedBannersArc({ items }: Props) {
  const router = useRouter()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const buffersRef = useRef<Array<HTMLCanvasElement | null>>([])
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 })
  const positionRef = useRef(0)
  const targetRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number | null>(null)
  const wheelTimerRef = useRef<number | null>(null)
  const reducedMotionRef = useRef(false)

  const dragRef = useRef<{
    pointerId: number
    startX: number
    lastX: number
    totalMoveX: number
  } | null>(null)

  const [indiceActivo, setIndiceActivo] = useState(0)
  const [listo, setListo] = useState(false)

  const total = items.length

  const obtenerMetricas = useCallback((W: number, H: number) => {
    const rawC = W < 650 ? 0.62 * W : Math.min(0.56 * W, 0.68 * H)
    // Reservamos margen vertical (~14%) porque en curva cóncava los bordes crecen
    const maxH = H * 0.86
    const C = Math.min(rawC, maxH * 0.75)
    const cardH = C * (4 / 3)
    const gap = 0.068 * C
    return { C, cardH, gap }
  }, [])

  const dibujar = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || total === 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const { w: W, h: H, dpr } = sizeRef.current
    if (W <= 0 || H <= 0) return

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)

    const { C, cardH, gap } = obtenerMetricas(W, H)
    if (C <= 0 || cardH <= 0) return

    const position = positionRef.current
    const paso = C + gap
    const centroIdx = Math.round(position)
    const slices = Math.max(1, Math.ceil(C / 5))
    const sliceW = C / slices

    const radius = 2.0 * C
    const focal = 1.45 * C

    // Curva cóncava (centro más alejado, costados más cercanos y grandes)
    const offsets = [0, -1, 1, -2, 2]
    for (const off of offsets) {
      const i = centroIdx + off
      const buf = buffersRef.current[modPositivo(i, total)]
      if (!buf) continue

      const cardCenter = (i - position) * paso
      const srcSliceW = buf.width / slices

      for (let s = 0; s < slices; s++) {
        const x0 = cardCenter - C / 2 + s * sliceW
        const x1 = x0 + sliceW

        const a0 = x0 / radius
        const a1 = x1 / radius
        if (Math.abs(a0) > CULL_RADIANS && Math.abs(a1) > CULL_RADIANS) continue

        const scale0 = focal / Math.max(0.35 * focal, focal - radius * (1 - Math.cos(a0)))
        const scale1 = focal / Math.max(0.35 * focal, focal - radius * (1 - Math.cos(a1)))

        const sx0 = W / 2 + radius * Math.sin(a0) * scale0
        const sx1 = W / 2 + radius * Math.sin(a1) * scale1

        const meanScale = (scale0 + scale1) / 2
        const drawH = cardH * meanScale
        const drawY = (H - drawH) / 2
        const drawW = Math.max(0.5, sx1 - sx0 + SLICE_OVERLAP_PX)

        ctx.drawImage(
          buf,
          s * srcSliceW,
          0,
          srcSliceW,
          buf.height,
          sx0,
          drawY,
          drawW,
          drawH
        )
      }
    }
  }, [obtenerMetricas, total])

  const actualizarAnuncio = useCallback(() => {
    if (total === 0) return
    const idx = modPositivo(Math.round(targetRef.current), total)
    setIndiceActivo((prev) => (prev === idx ? prev : idx))
  }, [total])

  const iniciarAnimacion = useCallback(() => {
    actualizarAnuncio()

    if (reducedMotionRef.current) {
      positionRef.current = targetRef.current
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      lastTimeRef.current = null
      dibujar()
      return
    }

    if (rafRef.current !== null) return

    const tick = (ahora: number) => {
      const anterior = lastTimeRef.current ?? ahora
      const dt = Math.min(ahora - anterior, 60)
      lastTimeRef.current = ahora

      const diff = targetRef.current - positionRef.current
      if (Math.abs(diff) <= SETTLE_EPSILON) {
        positionRef.current = targetRef.current
        dibujar()
        rafRef.current = null
        lastTimeRef.current = null
        return
      }

      const factor = 1 - Math.exp(-dt / 100)
      positionRef.current += diff * factor
      dibujar()
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }, [actualizarAnuncio, dibujar])

  // Preferencia de movimiento reducido
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reducedMotionRef.current = mq.matches
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // Cargar y decodificar todas las imágenes del admin antes del primer dibujo
  useEffect(() => {
    let cancelado = false
    buffersRef.current = new Array(items.length).fill(null)
    const fontFamily =
      typeof window !== 'undefined'
        ? getComputedStyle(document.body).fontFamily || 'sans-serif'
        : 'sans-serif'

    Promise.all([
      document.fonts?.ready.catch(() => undefined) ?? Promise.resolve(),
      ...items.map(async (item, idx) => {
        const img = new window.Image()
        img.src = item.imagenUrl
        try {
          await img.decode()
        } catch {
          // Si falla decode, esperamos onload si todavía no terminó
          if (!img.complete) {
            await new Promise<void>((res) => {
              img.onload = () => res()
              img.onerror = () => res()
            })
          }
        }
        return { img, idx }
      }),
    ]).then(([, ...resultados]) => {
      if (cancelado) return
      resultados.forEach(({ img, idx }) => {
        if (!img.naturalWidth) return
        buffersRef.current[idx] = construirBufferTarjeta(
          img,
          items[idx].descripcion,
          3 / 4,
          fontFamily
        )
      })
      setListo(true)
      dibujar()
    })

    return () => {
      cancelado = true
    }
  }, [items, dibujar])

  // Observar tamaño del contenedor y ajustar DPR (máx 2)
  useEffect(() => {
    const el = wrapperRef.current
    const canvas = canvasRef.current
    if (!el || !canvas) return

    const actualizarTamano = () => {
      const rect = el.getBoundingClientRect()
      const w = Math.round(rect.width)
      const h = Math.round(rect.height)
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)

      sizeRef.current = { w, h, dpr }
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
      dibujar()
    }

    actualizarTamano()
    const ro = new ResizeObserver(actualizarTamano)
    ro.observe(el)
    return () => ro.disconnect()
  }, [dibujar])

  // Limpiar timers y frames pendientes al desmontar
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current)
    }
  }, [])

  // Wheel horizontal (trackpad) sin interferir con el scroll vertical de la página
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || e.deltaX === 0) return
      e.preventDefault()

      const W = sizeRef.current.w || canvas.clientWidth || 360
      let delta = e.deltaX
      if (e.deltaMode === 1) delta *= 16
      else if (e.deltaMode === 2) delta *= W

      targetRef.current += delta / Math.max(280, 0.48 * W)
      iniciarAnimacion()

      if (wheelTimerRef.current !== null) window.clearTimeout(wheelTimerRef.current)
      wheelTimerRef.current = window.setTimeout(() => {
        targetRef.current = Math.round(targetRef.current)
        iniciarAnimacion()
      }, 180)
    }

    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [iniciarAnimacion])

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!e.isPrimary) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      totalMoveX: 0,
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return

    const dx = e.clientX - drag.lastX
    drag.lastX = e.clientX
    drag.totalMoveX += Math.abs(dx)

    const W = sizeRef.current.w || e.currentTarget.clientWidth || 360
    targetRef.current -= dx / Math.max(180, 0.56 * W)
    iniciarAnimacion()
  }

  function finalizarArrastre(e: React.PointerEvent<HTMLCanvasElement>, navegarSiClick: boolean) {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null

    if (navegarSiClick && drag.totalMoveX < 8 && total > 0) {
      const rect = e.currentTarget.getBoundingClientRect()
      const W = rect.width || sizeRef.current.w
      const H = rect.height || sizeRef.current.h
      const { C } = obtenerMetricas(W, H)
      const relX = e.clientX - rect.left - W / 2

      if (Math.abs(relX) <= C * 0.52) {
        const idx = modPositivo(Math.round(positionRef.current), total)
        const urlDestino = `/productos/${items[idx].producto.slug}`
        iniciarProgresoNavegacion(urlDestino)
        router.push(urlDestino)
        return
      }
      // Si tocó una tarjeta lateral que asoma, la centra
      targetRef.current = Math.round(targetRef.current) + (relX > 0 ? 1 : -1)
      iniciarAnimacion()
      return
    }

    targetRef.current = Math.round(targetRef.current)
    iniciarAnimacion()
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLCanvasElement>) {
    if (total === 0) return
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      targetRef.current = Math.round(targetRef.current) + 1
      iniciarAnimacion()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      targetRef.current = Math.round(targetRef.current) - 1
      iniciarAnimacion()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const idx = modPositivo(Math.round(targetRef.current), total)
      const urlDestino = `/productos/${items[idx].producto.slug}`
      iniciarProgresoNavegacion(urlDestino)
      router.push(urlDestino)
    }
  }

  function irAIndice(nuevoIdx: number) {
    if (total <= 1) return
    const actualMod = modPositivo(Math.round(targetRef.current), total)
    let delta = nuevoIdx - actualMod
    if (delta > total / 2) delta -= total
    if (delta < -total / 2) delta += total
    targetRef.current = Math.round(targetRef.current) + delta
    iniciarAnimacion()
  }

  const itemActivo = items[modPositivo(indiceActivo, total)]

  return (
    <div className="md:hidden">
      <div
        ref={wrapperRef}
        className="relative -mx-4 h-[310px] overflow-hidden sm:h-[370px]"
      >
        <canvas
          ref={canvasRef}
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
          className={`block h-full w-full touch-pan-y cursor-grab active:cursor-grabbing focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary transition-opacity duration-200 ${
            listo ? 'opacity-100' : 'opacity-0'
          }`}
        />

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
          className="mt-1 flex items-center justify-center"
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
