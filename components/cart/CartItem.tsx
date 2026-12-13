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
    <div className="flex gap-3 border-b border-primary/20 pb-4 md:gap-5 md:pb-5 last:border-b-0 last:pb-0">
      {/* Imagen */}
      <div className="relative h-20 w-20 shrink-0 self-center md:h-32 md:w-32">
        {item.imagen ? (
          <Image src={item.imagen} alt={item.nombre} fill sizes="(min-width: 768px) 128px, 80px" className="object-contain" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface text-[11px] text-muted">
            Sin imagen
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Nombre + eliminar */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {/* Marca / modelo en la misma línea */}
            <p className="line-clamp-2 text-sm font-semibold leading-tight sm:text-base md:text-lg">
              {item.marca && (
                <>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary md:text-[13px]">
                    {item.marca}
                  </span>
                  <span aria-hidden="true" className="mx-1.5 font-medium text-primary/40">/</span>
                </>
              )}
              {item.nombre}
            </p>
            {item.variante && (
              <p className="mt-0.5 text-[11px] text-muted md:text-sm">{item.variante}</p>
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
            <span className="text-lg font-semibold tabular-nums leading-none md:text-2xl tracking-tight text-text">
              ${subtotal.toLocaleString('es-AR')}
            </span>
            {item.cantidad > 1 && (
              <span className="text-[11px] text-muted md:text-sm">
                ${item.precio.toLocaleString('es-AR')} c/u
              </span>
            )}
          </div>
          {subtotalTransferencia !== null && (
            <p className="mt-1.5 flex w-fit items-baseline gap-1 bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700 md:text-sm">
              <span aria-hidden="true" className="text-primary">↳</span>
              ${subtotalTransferencia.toLocaleString('es-AR')} transferencia
            </p>
          )}
        </div>

        {/* Contador compacto (con más aire: es una acción aparte) */}
        <div className="mt-3 flex items-center gap-1.5">
          <button
            onClick={() => updateQuantity(item.productoId, item.varianteId, item.cantidad - 1)}
            aria-label="Restar cantidad"
            className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center border border-primary/40 transition-colors hover:border-primary"
          >
            <Minus size={14} strokeWidth={2} />
          </button>
          <span
            className="w-5 text-center text-xs md:w-7 md:text-base"
            aria-live="polite"
            aria-label={`Cantidad: ${item.cantidad}`}
          >
            {item.cantidad}
          </span>
          <button
            onClick={() => updateQuantity(item.productoId, item.varianteId, item.cantidad + 1)}
            disabled={alcanzoMaximo}
            aria-label="Sumar cantidad"
            className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center border border-primary/40 transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={14} strokeWidth={2} />
          </button>
          {alcanzoMaximo && (
            <span className="ml-1 text-[11px] text-muted md:text-sm">
              {item.stock === 1 ? 'Último disponible' : 'Máximo disponible'}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}