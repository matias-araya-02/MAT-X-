'use client'

import { useState } from 'react'
import type { MouseEvent } from 'react'
import { useFavoritosStore } from '@/store/favoritos'
import { Heart } from 'lucide-react'

interface Props {
  productoId: string
  nombre?: string
  variante?: 'card' | 'detalle'
}

export function FavoritoButton({ productoId, nombre, variante = 'card' }: Props) {
  const activo = useFavoritosStore((s) => s.ids.includes(productoId))
  const toggle = useFavoritosStore((s) => s.toggle)
  const [animar, setAnimar] = useState(false)

  function handleClick(e: MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    toggle(productoId)
    setAnimar(true)
  }

  const corazon = (size: number, sizeClass = '') => (
    <Heart
      key={activo ? 'on' : 'off'}
      size={size}
      strokeWidth={1.75}
      fill={activo ? 'currentColor' : 'none'}
      className={`${animar && activo ? 'animate-heart-pop' : ''} ${sizeClass}`.trim()}
    />
  )

  const accion = activo ? 'Quitar de favoritos' : 'Agregar a favoritos'
  const ariaLabel = nombre ? `${accion}: ${nombre}` : accion

  if (variante === 'detalle') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={activo}
        aria-label={ariaLabel}
        title={accion}
        className="flex h-12 w-12 shrink-0 items-center justify-center border border-primary/40 bg-white text-primary transition-colors hover:border-primary hover:bg-surface"
      >
        {corazon(22)}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={activo}
      aria-label={ariaLabel}
      className="flex h-7 w-7 items-center justify-center border border-primary/30 bg-white text-primary transition-colors hover:border-primary hover:bg-surface sm:h-9 sm:w-9"
    >
      {corazon(18, 'h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]')}
    </button>
  )
}
