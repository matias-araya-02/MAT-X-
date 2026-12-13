'use client'

import { useEffect, useRef, useState } from 'react'
import { useCartStore } from '@/store/cart'
import { calcularPrecioFinal } from '@/lib/pricing'
import type { Producto, Variante, Imagen, Categoria, Marca } from '@prisma/client'
import { Check, Minus, Plus, ShoppingCart } from 'lucide-react'

type ProductoConRelaciones = Producto & {
  categoria: Pick<Categoria, 'nombre' | 'slug'>
  marca: Pick<Marca, 'nombre'> | null
  imagenes: Imagen[]
  variantes: Variante[]
}

interface Props {
  producto: ProductoConRelaciones
  accionExtra?: React.ReactNode
}

export function AddToCartButton({ producto, accionExtra }: Props) {
  const addItem = useCartStore((s) => s.addItem)
  const [varianteSeleccionada, setVarianteSeleccionada] = useState<Variante | null>(
    producto.variantes.length === 1 ? producto.variantes[0] : null
  )
  const [cantidad, setCantidad] = useState(1)
  const [limite, setLimite] = useState(false)
  const [agregado, setAgregado] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  const tieneVariantes = producto.variantes.length > 0
  const imagen = producto.imagenes[0]?.url

  const stockDisponible = varianteSeleccionada
    ? varianteSeleccionada.stock
    : tieneVariantes
      ? 0
      : producto.stock

  const precioBase = varianteSeleccionada?.precio ?? producto.precio
  const precioFinal = calcularPrecioFinal(precioBase, producto.descuento)

  const puedeAgregar =
    (!tieneVariantes || varianteSeleccionada !== null) && stockDisponible > 0

  function handleAgregar() {
    if (!puedeAgregar) return

    const varianteId = varianteSeleccionada?.id
    const enCarrito =
      useCartStore
        .getState()
        .items.find((i) => i.productoId === producto.id && i.varianteId === varianteId)?.cantidad ?? 0

    if (enCarrito >= stockDisponible) {
      setAgregado(false)
      setLimite(true)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setLimite(false), 1500)
      return
    }

    addItem({
      productoId: producto.id,
      varianteId,
      nombre: producto.nombre,
      marca: producto.marca?.nombre,
      variante: varianteSeleccionada?.nombre,
      precio: precioFinal,
      cantidad: Math.min(cantidad, stockDisponible - enCarrito),
      stock: stockDisponible,
      imagen,
    })
    setLimite(false)
    setAgregado(true)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setAgregado(false), 1500)
  }

  return (
    <div className="space-y-6">
      {/* Selector de variante */}
      {tieneVariantes && (
        <div>
          <p className="font-mono text-xs text-muted uppercase tracking-wider mb-2">
            Variante
          </p>
          <div className="flex flex-wrap gap-2">
            {producto.variantes.map((v) => (
              <button
                key={v.id}
                onClick={() => {
                  setVarianteSeleccionada(v)
                  setCantidad((c) => Math.max(1, Math.min(c, v.stock)))
                }}
                disabled={v.stock === 0}
                className={`px-4 py-2 font-sans text-sm font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${varianteSeleccionada?.id === v.id
                  ? 'bg-primary text-white border-primary'
                  : 'border-primary/40 text-text hover:border-primary'
                  }`}
              >
                {v.nombre}
                {v.stock === 0 && ' (sin stock)'}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Cantidad */}
      <div className="flex items-center gap-4">
        <p className="font-mono text-sm text-muted uppercase tracking-wider">
          Cantidad
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCantidad((c) => Math.max(1, c - 1))}
            aria-label="Disminuir cantidad"
            className="w-9 h-9 border border-primary/40 hover:border-primary flex items-center justify-center transition-colors"
          >
            <Minus size={16} strokeWidth={2} />
          </button>
          <span className="font-mono text-lg w-8 text-center">{cantidad}</span>
          <button
            type="button"
            onClick={() => setCantidad((c) => Math.min(stockDisponible, c + 1))}
            disabled={cantidad >= stockDisponible}
            aria-label="Aumentar cantidad"
            className="w-9 h-9 border border-primary/40 hover:border-primary flex items-center justify-center transition-colors disabled:opacity-40"
          >
            <Plus size={16} strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* Botón agregar + acción extra (favoritos) */}
      <div className="flex items-stretch gap-3">
        <button
          onClick={handleAgregar}
          disabled={!puedeAgregar}
          className={
            agregado
              ? 'flex-1 border border-primary bg-white text-primary font-heading font-bold uppercase tracking-wider px-6 py-3 transition-all duration-200 flex items-center justify-center gap-2'
              : 'btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2'
          }
        >
          {agregado ? (
            <>
              <Check size={18} strokeWidth={2.5} />
              ¡Agregado al carrito!
            </>
          ) : (
            <>
              <ShoppingCart size={18} strokeWidth={2} />
              {!puedeAgregar
                ? tieneVariantes && !varianteSeleccionada
                  ? 'Seleccioná una variante'
                  : 'Sin stock'
                : limite
                  ? 'Stock máximo'
                  : 'Agregar al carrito'}
            </>
          )}
        </button>
        {accionExtra}
      </div>

      {tieneVariantes && !varianteSeleccionada && (
        <p className="font-mono text-xs text-muted text-center">
          Seleccioná una opción para continuar
        </p>
      )}
    </div>
  )
}