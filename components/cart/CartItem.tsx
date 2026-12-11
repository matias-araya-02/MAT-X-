'use client'

import Image from 'next/image'
import { useCartStore } from '@/store/cart'
import type { CartItem as CartItemType } from '@/store/cart'
import { X, Minus, Plus } from 'lucide-react'

interface Props {
  item: CartItemType
  descuentoTransferencia?: number
  /** Lo maneja el drawer para poder mostrar "Deshacer" */
  onRemove: (item: CartItemType) => void
}

export function CartItem({ item, descuentoTransferencia = 0, onRemove }: Props) {
  const { updateQuantity } = useCartStore()
  const alcanzoMaximo = item.stock !== undefined && item.cantidad >= item.stock
  const subtotal = item.precio * item.cantidad
  const subtotalTransferencia =
    descuentoTransferencia > 0
      ? Math.round(subtotal * (1 - descuentoTransferencia / 100))
      : null

  return (
    <div className="flex gap-3 border-b border-primary/30 pb-4 last:border-b-0 last:pb-0">
      {/* Imagen */}
      <div className="relative h-20 w-20 shrink-0 self-center">
        {item.imagen ? (
          <Image src={item.imagen} alt={item.nombre} fill sizes="80px" className="object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface font-mono text-[10px] text-muted">
            Sin imagen
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Nombre + eliminar */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="line-clamp-2 font-heading text-sm font-bold leading-tight sm:text-base">
              {item.nombre}
            </p>
            {item.variante && (
              <p className="mt-0.5 font-mono text-[11px] text-muted">{item.variante}</p>
            )}
          </div>

          <button
            onClick={() => onRemove(item)}
            aria-label={`Eliminar ${item.nombre} del carrito`}
            className="-mb-2 -mr-2 -mt-2 flex h-9 w-9 shrink-0 items-center justify-center text-muted transition-colors hover:text-red-400"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </div>

        {/* Precios (pegados al nombre) */}
        <div className="mt-1.5">
          <div className="flex flex-wrap items-baseline gap-x-1.5">
            <span className="font-sans text-lg font-bold leading-none tracking-tight text-text">
              ${subtotal.toLocaleString('es-AR')}
            </span>
            {item.cantidad > 1 && (
              <span className="font-mono text-[10px] text-muted">
                ${item.precio.toLocaleString('es-AR')} c/u
              </span>
            )}
          </div>
          {subtotalTransferencia !== null && (
            <p className="mt-1.5 flex w-fit items-baseline gap-1 bg-green-50 px-1.5 py-0.5 font-mono text-[11px] leading-snug text-green-700">
              <span aria-hidden="true" className="font-bold text-primary">↳</span>
              ${subtotalTransferencia.toLocaleString('es-AR')} transferencia
            </p>
          )}
        </div>

        {/* Contador compacto (con más aire: es una acción aparte) */}
        <div className="mt-3 flex items-center gap-1.5">
          <button
            onClick={() => updateQuantity(item.productoId, item.varianteId, item.cantidad - 1)}
            aria-label="Restar cantidad"
            className="flex h-8 w-8 items-center justify-center border border-primary/40 transition-colors hover:border-primary"
          >
            <Minus size={12} strokeWidth={2.5} />
          </button>
          <span
            className="w-5 text-center font-mono text-xs"
            aria-live="polite"
            aria-label={`Cantidad: ${item.cantidad}`}
          >
            {item.cantidad}
          </span>
          <button
            onClick={() => updateQuantity(item.productoId, item.varianteId, item.cantidad + 1)}
            disabled={alcanzoMaximo}
            aria-label="Sumar cantidad"
            className="flex h-8 w-8 items-center justify-center border border-primary/40 transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={12} strokeWidth={2.5} />
          </button>
          {alcanzoMaximo && (
            <span className="ml-1 font-mono text-[10px] text-muted">
              {item.stock === 1 ? 'Último disponible' : 'Máximo disponible'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}