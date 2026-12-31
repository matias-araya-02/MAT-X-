'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react'
import type { Imagen } from '@prisma/client'
import { ImageLightbox } from './ImageLightbox'

interface Props {
  imagenes: Imagen[]
  nombre: string
  imagenTarget?: { id: string; seq: number } | null
  badgeSlot?: React.ReactNode
}

// Nivel de zoom al pasar el cursor (2 = el doble)
const ZOOM = 2

// Distancia mínima (px) para que un deslizamiento con el dedo cambie de imagen
const UMBRAL_SWIPE = 50

export function Gallery({ imagenes, nombre, imagenTarget, badgeSlot }: Props) {
  // "previa" se guarda para saber qué imágenes pueden animarse y cuáles deben "saltar" sin animación
  const [pos, setPos] = useState({ activa: 0, previa: 0 })
  const [ultimoTargetSeq, setUltimoTargetSeq] = useState(imagenTarget?.seq ?? 0)
  const [zoom, setZoom] = useState({ activo: false, x: 50, y: 50 })
  const [lightboxAbierto, setLightboxAbierto] = useState(false)
  const touchInicioX = useRef<number | null>(null)
  const touchDeltaX = useRef(0)
  const seDeslizoTouch = useRef(false)

  // Ajustar slide cuando cambia la variante seleccionada (patrón oficial sin useEffect)
  if (imagenTarget && imagenTarget.seq !== ultimoTargetSeq) {
    setUltimoTargetSeq(imagenTarget.seq)
    const idx = imagenes.findIndex((img) => img.id === imagenTarget.id)
    if (idx !== -1 && idx !== pos.activa) {
      setPos({ activa: idx, previa: pos.activa })
    }
  }

  if (imagenes.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center bg-surface font-mono text-sm text-muted">
        Sin imagen
      </div>
    )
  }

  const total = imagenes.length
  const hayMultiples = total > 1
  const { activa, previa } = pos

  function irA(i: number) {
    setPos((p) => ({ activa: i, previa: p.activa }))
  }

  function anterior() {
    setPos((p) => ({ activa: (p.activa - 1 + total) % total, previa: p.activa }))
  }

  function siguiente() {
    setPos((p) => ({ activa: (p.activa + 1) % total, previa: p.activa }))
  }

  // Posición de la imagen i respecto de la activa, en "pantallas":
  // 0 = visible, 1 = esperando a la derecha, -1 = esperando a la izquierda.
  // Con 3 o más imágenes es circular: la última queda a la izquierda de la primera.
  function offsetDe(i: number, actual: number) {
    if (total < 3) return i - actual
    const mitad = Math.floor(total / 2)
    return ((i - actual + total + mitad) % total) - mitad
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (!hayMultiples) return
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      anterior()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      siguiente()
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    // Solo con mouse: en pantallas táctiles no se hace zoom
    if (e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setZoom({ activo: true, x, y })
  }

  function onPointerLeave() {
    setZoom((z) => ({ ...z, activo: false }))
  }

  // Swipe en pantallas táctiles
  function onTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    touchInicioX.current = e.touches[0].clientX
    touchDeltaX.current = 0
    seDeslizoTouch.current = false
  }

  function onTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    if (touchInicioX.current === null) return
    touchDeltaX.current = e.touches[0].clientX - touchInicioX.current
    if (Math.abs(touchDeltaX.current) > 10) {
      seDeslizoTouch.current = true
    }
  }

  function onTouchEnd() {
    if (hayMultiples && Math.abs(touchDeltaX.current) > UMBRAL_SWIPE) {
      if (touchDeltaX.current < 0) siguiente()
      else anterior()
    }
    touchInicioX.current = null
    touchDeltaX.current = 0
  }

  function abrirLightbox() {
    if (seDeslizoTouch.current) {
      seDeslizoTouch.current = false
      return
    }
    setZoom((z) => ({ ...z, activo: false }))
    setLightboxAbierto(true)
  }

  return (
    <div className="space-y-4">
      {/* Imagen principal */}
      <div
        tabIndex={hayMultiples ? 0 : undefined}
        onKeyDown={onKeyDown}
        aria-label={`Galería de ${nombre}`}
        className="group relative aspect-square cursor-zoom-in touch-pan-y overflow-hidden bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onClick={abrirLightbox}
      >
        {imagenes.map((img, i) => {
          const esActiva = i === activa
          const escala = img.escala ?? 100

          const offset = offsetDe(i, activa)
          const offsetPrevio = offsetDe(i, previa)

          // Si la imagen "da la vuelta" de un extremo al otro, se reubica sin animar
          // (está fuera de la vista), así no cruza por encima de las demás.
          const saltoDeExtremo = Math.abs(offset - offsetPrevio) > Math.floor(total / 2)

          return (
            <div
              key={img.id}
              aria-hidden={!esActiva}
              className={`absolute inset-0 ${saltoDeExtremo
                ? ''
                : 'transition-transform duration-500 ease-out motion-reduce:transition-none'
                }`}
              style={{ transform: `translateX(${offset * 100}%)` }}
            >
              <div
                className="relative h-full w-full"
                style={{
                  transform: escala !== 100 ? `scale(${escala / 100})` : undefined,
                }}
              >
                <Image
                  src={img.url}
                  alt={img.alt ?? nombre}
                  fill
                  className="object-contain transition-transform duration-200 ease-out"
                  style={{
                    // El zoom solo se aplica a la imagen visible
                    transform: esActiva && zoom.activo ? `scale(${ZOOM})` : 'scale(1)',
                    transformOrigin: `${zoom.x}% ${zoom.y}%`,
                  }}
                  sizes="(max-width: 768px) 100vw, 1000px"
                  priority={i === 0}
                  loading={i === 0 ? undefined : 'eager'}
                  draggable={false}
                />
              </div>
            </div>
          )
        })}

        {badgeSlot && (
          <div className="pointer-events-none absolute left-3 top-3 z-10">
            {badgeSlot}
          </div>
        )}

        {/* Botón para abrir en pantalla completa (útil especialmente en mobile) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setZoom((z) => ({ ...z, activo: false }))
            setLightboxAbierto(true)
          }}
          onPointerEnter={() => setZoom((z) => ({ ...z, activo: false }))}
          onPointerMove={(e) => e.stopPropagation()}
          aria-label={`Ampliar imagen de ${nombre}`}
          className="absolute bottom-3 left-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center border border-primary/20 bg-white/90 text-text shadow-sm backdrop-blur-sm transition-colors hover:border-primary hover:bg-primary hover:text-white"
        >
          <ZoomIn size={16} strokeWidth={2} />
        </button>

        {hayMultiples && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                anterior()
              }}
              onPointerEnter={() => setZoom((z) => ({ ...z, activo: false }))}
              onPointerMove={(e) => e.stopPropagation()}
              aria-label="Imagen anterior"
              className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center border border-primary/20 bg-white/90 text-text shadow-sm backdrop-blur-sm transition-colors hover:border-primary hover:bg-primary hover:text-white"
            >
              <ChevronLeft size={18} strokeWidth={2} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                siguiente()
              }}
              onPointerEnter={() => setZoom((z) => ({ ...z, activo: false }))}
              onPointerMove={(e) => e.stopPropagation()}
              aria-label="Imagen siguiente"
              className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center border border-primary/20 bg-white/90 text-text shadow-sm backdrop-blur-sm transition-colors hover:border-primary hover:bg-primary hover:text-white"
            >
              <ChevronRight size={18} strokeWidth={2} />
            </button>

            <span className="pointer-events-none absolute bottom-3 right-3 z-10 border border-primary/15 bg-white/90 px-2 py-0.5 font-mono text-xs text-muted">
              {activa + 1} / {total}
            </span>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {hayMultiples && (
        <div className="flex flex-wrap gap-2">
          {imagenes.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => irA(i)}
              aria-label={`Ver imagen ${i + 1}`}
              aria-current={i === activa}
              className={`relative h-16 w-16 border bg-white transition-colors ${i === activa
                ? 'border-primary ring-1 ring-primary'
                : 'border-primary/20 hover:border-primary/50'
                }`}
            >
              <Image
                src={img.url}
                alt={img.alt ?? `${nombre} ${i + 1}`}
                fill
                className="object-contain p-1"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxAbierto && (
        <ImageLightbox
          imagenes={imagenes}
          nombre={nombre}
          indiceInicial={activa}
          onClose={() => setLightboxAbierto(false)}
          onChangeIndex={(i) => {
            if (i !== activa) irA(i)
          }}
        />
      )}
    </div>
  )
} 