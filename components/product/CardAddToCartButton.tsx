'use client'

import { useState } from 'react'
import { useCartStore } from '@/store/cart'
import { ShoppingCart } from 'lucide-react'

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
  const openCart = useCartStore((s) => s.openCart)
  const [limite, setLimite] = useState(false)

  const sinStock = stock === 0

  function handleClick() {
    // Se lee el estado al momento del click (no en el render) para evitar
    // diferencias de hidratación con el carrito persistido en localStorage.
    const enCarrito =
      useCartStore
        .getState()
        .items.find((i) => i.productoId === productoId && !i.varianteId)?.cantidad ?? 0

    if (enCarrito >= stock) {
      setLimite(true)
      setTimeout(() => setLimite(false), 1500)
      return
    }

    addItem({ productoId, nombre, marca, precio, imagen, stock })
    openCart()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={sinStock}
      aria-label={
        sinStock ? 'Sin stock' : limite ? 'Stock máximo' : `Agregar ${nombre} al carrito`
      }
      className="btn-cart gap-1.5"
    >
      {sinStock ? (
        'Sin stock'
      ) : limite ? (
        'Stock máximo'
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