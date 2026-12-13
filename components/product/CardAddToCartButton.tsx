'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ShoppingCart } from 'lucide-react'
import { useCartStore } from '@/store/cart'

interface Props {
  productoId: string
  nombre: string
  marca?: string | null
  precio: number // precio final con descuento de producto
  imagen?: string
  stock: number
}

export function CardAddToCartButton({ productoId, nombre, marca, precio, imagen, stock }: Props) {
  const addItem = useCartStore((s) => s.addItem)
  const [limite, setLimite] = useState(false)
  const [agregado, setAgregado] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const sinStock = stock === 0

  function handleClick() {
    // Se lee el estado al momento del click (no en el render) para evitar
    // diferencias de hidratación con el carrito persistido en localStorage.
    const enCarrito =
      useCartStore
        .getState()
        .items.find((i) => i.productoId === productoId && !i.varianteId)?.cantidad ?? 0

    if (enCarrito >= stock) {
      setAgregado(false)
      setLimite(true)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setLimite(false), 1500)
      return
    }

    addItem({ productoId, nombre, marca, precio, imagen, stock })
    setLimite(false)
    setAgregado(true)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setAgregado(false), 1500)
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={sinStock}
      aria-label={
        sinStock
          ? 'Sin stock'
          : limite
            ? 'Stock máximo'
            : agregado
              ? `${nombre} agregado al carrito`
              : `Agregar ${nombre} al carrito`
      }
      className={
        agregado
          ? 'btn-cart gap-1.5 !bg-white !text-primary !transform-none !shadow-[inset_0_0_0_1px_#7c3aed]'
          : 'btn-cart gap-1.5'
      }
    >
      {sinStock ? (
        'Sin stock'
      ) : limite ? (
        'Stock máximo'
      ) : agregado ? (
        <>
          <Check size={14} strokeWidth={2.5} className="shrink-0" />
          <span className="sm:hidden">Agregado</span>
          <span className="hidden sm:inline">¡Agregado!</span>
        </>
      ) : (
        <>
          <ShoppingCart size={14} strokeWidth={2} className="shrink-0 sm:hidden" />
          <span className="sm:hidden">Agregar</span>
          <span className="hidden sm:inline">Agregar al carrito</span>
        </>
      )}
    </button>
  )
}