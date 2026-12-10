'use client'

import Image from 'next/image'
import { useCartStore } from '@/store/cart'
import type { CartItem as CartItemType } from '@/store/cart'
import { X, Minus, Plus } from 'lucide-react'

interface Props {
  item: CartItemType
}

export function CartItem({ item }: Props) {
  const { updateQuantity, removeItem } = useCartStore()
  const alcanzoMaximo = item.stock !== undefined && item.cantidad >= item.stock
  const subtotal = item.precio * item.cantidad

  return (
    <div className="flex gap-3">
      {/* Imagen (si no hay, queda un recuadro vacío para que todo siga alineado) */}
      <div className="relative h-[72px] w-[72px] flex-shrink-0 rounded border border-primary/10 bg-surface sm:h-20 sm:w-20">
        {item.imagen && (
          <Image
            src={item.imagen}
            alt={item.nombre}
            fill
            className="object-contain p-1.5"
            sizes="80px"
          />
        )}
      </div>

      {/* Info */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Nombre + eliminar */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-2 font-heading text-sm font-bold leading-tight">
              {item.nombre}
            </p>
            {item.variante && (
              <p className="mt-0.5 font-mono text-xs text-muted">{item.variante}</p>
            )}
          </div>

          <button
            onClick={() => removeItem(item.productoId, item.varianteId)}
            className="-mr-2 -mt-2 flex h-9 w-9 shrink-0 items-center justify-center text-muted transition-colors hover:text-red-400"
            aria-label={`Eliminar ${item.nombre} del carrito`}
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Cantidad + precio */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="inline-flex items-center border border-primary/30">
            <button
              onClick={() => updateQuantity(item.productoId, item.varianteId, item.cantidad - 1)}
              aria-label="Restar cantidad"
              className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-primary/5"
            >
              <Minus size={14} strokeWidth={2.5} />
            </button>
            <span
              className="w-8 text-center font-mono text-sm"
              aria-live="polite"
              aria-label={`Cantidad: ${item.cantidad}`}
            >
              {item.cantidad}
            </span>
            <button
              onClick={() => updateQuantity(item.productoId, item.varianteId, item.cantidad + 1)}
              disabled={alcanzoMaximo}
              aria-label="Sumar cantidad"
              className="flex h-9 w-9 items-center justify-center transition-colors hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <Plus size={14} strokeWidth={2.5} />
            </button>
          </div>

          <div className="text-right">
            <p className="font-sans text-base font-bold leading-none text-text">
              ${subtotal.toLocaleString('es-AR')}
            </p>
            {item.cantidad > 1 && (
              <p className="mt-1 font-mono text-[11px] leading-none text-muted">
                ${item.precio.toLocaleString('es-AR')} c/u
              </p>
            )}
          </div>
        </div>

        {alcanzoMaximo && (
          <p className="mt-1.5 font-mono text-[11px] text-muted">Máximo disponible</p>
        )}
      </div>
    </div>
  )
}