'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Imagen } from '@prisma/client'

interface Props {
  imagenes: Imagen[]
  nombre: string
}

// Nivel de zoom al pasar el cursor (2 = el doble)
const ZOOM = 2

export function Gallery({ imagenes, nombre }: Props) {
  const [activa, setActiva] = useState(0)
  const [zoom, setZoom] = useState({ activo: false, x: 50, y: 50 })

  if (imagenes.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center bg-surface font-mono text-sm text-muted">
        Sin imagen
      </div>
    )
  }

  const hayMultiples = imagenes.length > 1

  function anterior() {
    setActiva((i) => (i - 1 + imagenes.length) % imagenes.length)
  }

  function siguiente() {
    setActiva((i) => (i + 1) % imagenes.length)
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

  return (
    <div className="space-y-4">
      {/* Imagen principal */}
      <div
        tabIndex={hayMultiples ? 0 : undefined}
        onKeyDown={onKeyDown}
        aria-label={`Galería de ${nombre}`}
        className="group relative flex aspect-square cursor-zoom-in items-center justify-center overflow-hidden bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        <div
          className="relative h-full w-full"
          style={{
            transform:
              (imagenes[activa].escala ?? 100) !== 100
                ? `scale(${(imagenes[activa].escala ?? 100) / 100})`
                : undefined,
          }}
        >
          <Image
            src={imagenes[activa].url}
            alt={imagenes[activa].alt ?? nombre}
            fill
            className="object-contain transition-transform duration-200 ease-out"
            style={{
              transform: zoom.activo ? `scale(${ZOOM})` : 'scale(1)',
              transformOrigin: `${zoom.x}% ${zoom.y}%`,
            }}
            sizes="(max-width: 768px) 100vw, 1000px"
            priority
          />
        </div>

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
              {activa + 1} / {imagenes.length}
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
              onClick={() => setActiva(i)}
              aria-label={`Ver imagen ${i + 1}`}
              aria-current={i === activa}
              className={`relative h-16 w-16 border bg-white transition-colors ${
                i === activa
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
    </div>
  )
}