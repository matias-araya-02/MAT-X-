'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useFavoritosStore, type ProductoFavorito } from '@/store/favoritos'
import { ProductCard } from '@/components/product/ProductCard'
import { ProximoCard, type ProximoData } from '@/components/home/ProximoCard'
import { generarLinkAvisoWhatsApp } from '@/lib/whatsapp'
import { Heart } from 'lucide-react'

function Esqueleto() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="aspect-[3/4] animate-pulse border border-primary/10 bg-surface"
        />
      ))}
    </div>
  )
}

export function FavoritosView() {
  const hidratado = useFavoritosStore((s) => s.hidratado)
  const ids = useFavoritosStore((s) => s.ids)
  const productos = useFavoritosStore((s) => s.productos)
  const proximos = useFavoritosStore((s) => s.proximos)
  const descuentoTransferencia = useFavoritosStore((s) => s.descuentoTransferencia)
  const cargando = useFavoritosStore((s) => s.cargando)
  const error = useFavoritosStore((s) => s.error)
  const cargar = useFavoritosStore((s) => s.cargar)

  useEffect(() => {
    if (hidratado && !error) cargar()
  }, [hidratado, error, ids, cargando, cargar])

  type ItemFavorito =
    | { tipo: 'producto'; data: ProductoFavorito }
    | { tipo: 'proximo'; data: ProximoData }

  const lista: ItemFavorito[] = ids.flatMap<ItemFavorito>((id) => {
    if (productos[id]) return [{ tipo: 'producto', data: productos[id] }]
    if (proximos[id]) return [{ tipo: 'proximo', data: proximos[id] }]
    return []
  })

  // Antes de leer localStorage no se muestra "vacío" para evitar el parpadeo
  if (!hidratado) return <Esqueleto />

  if (ids.length === 0) {
    return (
      <div className="flex min-h-[50svh] flex-col items-center justify-center text-center sm:min-h-[40svh]">
        <Heart size={40} strokeWidth={1.5} className="mb-3.5 text-muted" />
        <p className="text-sm text-muted">
          Todavía no guardaste ningún producto.
        </p>
        <Link
          href="/productos"
          className="btn-primary mt-5 inline-flex items-center justify-center !px-5 !py-2.5 text-xs sm:text-sm"
        >
          Ver productos
        </Link>
      </div>
    )
  }

  if (lista.length === 0) {
    if (!error) return <Esqueleto />
    return (
      <div className="py-14 text-center sm:py-20">
        <p className="text-sm text-muted sm:text-base">No pudimos cargar tus favoritos.</p>
        <button
          type="button"
          onClick={() => cargar()}
          className="btn-primary mt-6 inline-flex items-center justify-center !px-6 text-sm"
        >
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <>
      <p className="mb-4 font-mono text-xs uppercase tracking-wider text-muted sm:mb-6">
        <span className="font-bold text-text">{lista.length}</span>{' '}
        producto{lista.length !== 1 ? 's' : ''}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {lista.map((item) =>
          item.tipo === 'producto' ? (
            <ProductCard
              key={item.data.id}
              producto={item.data}
              descuentoTransferencia={descuentoTransferencia}
            />
          ) : (
            <ProximoCard
              key={item.data.id}
              item={item.data}
              href={generarLinkAvisoWhatsApp(item.data.nombre, item.data.marca)}
            />
          )
        )}
      </div>
    </>
  )
}
