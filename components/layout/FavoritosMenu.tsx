'use client'

import { useEffect } from 'react'
import type { RefObject } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, X } from 'lucide-react'
import { useFavoritosStore, type ProductoFavorito } from '@/store/favoritos'
import type { ProximoData } from '@/components/home/ProximoCard'
import { calcularPrecioFinal } from '@/lib/pricing'

function Contador({ n }: { n: number }) {
  if (n === 0) return null
  return (
    <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-[1rem] place-items-center rounded-full bg-primary px-1 font-sans text-[10px] font-bold leading-none tabular-nums text-white">
      {n}
    </span>
  )
}

interface Props {
  abierto: boolean
  onToggle: () => void
  onCerrar: () => void
  btnRef: RefObject<HTMLButtonElement | null>
}

type ItemFavorito =
  | { tipo: 'producto'; data: ProductoFavorito }
  | { tipo: 'proximo'; data: ProximoData }

export function FavoritosMenu({ abierto, onToggle, onCerrar, btnRef }: Props) {
  const hidratado = useFavoritosStore((s) => s.hidratado)
  const ids = useFavoritosStore((s) => s.ids)
  const productos = useFavoritosStore((s) => s.productos)
  const proximos = useFavoritosStore((s) => s.proximos)
  const descuentoTransferencia = useFavoritosStore((s) => s.descuentoTransferencia)
  const cargando = useFavoritosStore((s) => s.cargando)
  const error = useFavoritosStore((s) => s.error)
  const cargar = useFavoritosStore((s) => s.cargar)
  const quitar = useFavoritosStore((s) => s.quitar)

  const cantidad = ids.length
  const lista: ItemFavorito[] = ids.flatMap<ItemFavorito>((id) => {
    if (productos[id]) return [{ tipo: 'producto', data: productos[id] }]
    if (proximos[id]) return [{ tipo: 'proximo', data: proximos[id] }]
    return []
  })

  // Trae los datos de los favoritos solo cuando se abre el panel
  useEffect(() => {
    if (abierto && hidratado && !error) cargar()
  }, [abierto, hidratado, error, ids, cargando, cargar])

  const label = `Favoritos${cantidad > 0 ? ` (${cantidad})` : ''}`

  return (
    <div className="relative">
      {/* Mobile: va directo a la página */}
      <Link
        href="/favoritos"
        aria-label={label}
        className="relative flex p-2 text-muted transition-colors hover:text-primary md:hidden"
      >
        <Heart size={22} strokeWidth={1.75} />
        <Contador n={cantidad} />
      </Link>

      {/* Desktop: abre el dropdown */}
      <button
        ref={btnRef}
        type="button"
        onClick={onToggle}
        aria-label={label}
        aria-expanded={abierto}
        aria-haspopup="true"
        className={`relative hidden p-2 transition-colors md:flex ${
          abierto ? 'text-primary' : 'text-muted hover:text-primary'
        }`}
      >
        <Heart size={22} strokeWidth={1.75} />
        <Contador n={cantidad} />
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label="Favoritos"
          className="absolute right-0 top-full z-40 mt-2 hidden w-[26rem] border border-primary/20 bg-background shadow-xl md:block"
        >
          {/* Cabecera */}
          <div className="flex items-center gap-3 border-b border-primary/15 px-4 py-3">
            <h2 className="flex items-center gap-2 font-heading text-sm font-bold uppercase tracking-wider text-text">
              <span aria-hidden className="h-px w-4 bg-primary" />
              Favoritos
            </h2>
            {cantidad > 0 && (
              <span className="bg-primary/10 px-2 py-1 text-xs leading-none text-primary">
                {cantidad} {cantidad === 1 ? 'producto' : 'productos'}
              </span>
            )}
          </div>

          {cantidad === 0 ? (
            <div className="px-4 py-8 text-center">
              <Heart size={36} strokeWidth={1.5} className="mx-auto mb-3 text-muted" />
              <p className="text-sm text-muted">
                Todavía no guardaste ningún producto.
              </p>
              <Link
                href="/productos"
                onClick={onCerrar}
                className="btn-primary mt-4 inline-flex items-center justify-center !px-5 !py-2.5 text-xs"
              >
                Ver productos
              </Link>
            </div>
          ) : (
            <>
              <ul
                data-lenis-prevent
                className="max-h-96 divide-y divide-primary/15 overflow-y-auto"
              >
                {lista.map((item) => {
                  if (item.tipo === 'producto') {
                    const p = item.data
                    const precioFinal = calcularPrecioFinal(p.precio, p.descuento)
                    const tieneDescuento = (p.descuento ?? 0) > 0
                    const precioTransferencia =
                      descuentoTransferencia > 0
                        ? Math.round(precioFinal * (1 - descuentoTransferencia / 100))
                        : null
                    const stockTotal =
                      p.variantes.length > 0
                        ? p.variantes.reduce((acc, v) => acc + v.stock, 0)
                        : p.stock
                    const sinStock = stockTotal === 0

                    return (
                      <li
                        key={p.id}
                        className="flex items-center gap-2 pr-2 transition-shadow hover:ring-1 hover:ring-inset hover:ring-primary/60"
                      >
                        <Link
                          href={`/productos/${p.slug}`}
                          onClick={onCerrar}
                          className="flex min-w-0 flex-1 items-center gap-3 p-3"
                        >
                          <div className="relative h-16 w-16 shrink-0 bg-white">
                            {p.imagenes[0] ? (
                              <Image
                                src={p.imagenes[0].url}
                                alt=""
                                fill
                                sizes="64px"
                                className="object-contain p-1"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-surface text-[10px] text-muted">
                                MAT-X
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 font-medium">
                            {/* Marca / Categoría */}
                            <div className="flex items-center gap-1.5 text-[10px] uppercase leading-none tracking-wider">
                              {p.marca && (
                                <span className="truncate font-bold text-primary">
                                  {p.marca.nombre}
                                </span>
                              )}
                              {p.marca && <span className="text-primary/40">/</span>}
                              <span className="truncate text-muted">
                                {p.categoria.nombre}
                              </span>
                              {sinStock && (
                                <span className="ml-auto shrink-0 bg-zinc-800/80 px-1.5 py-0.5 text-white">
                                  Sin stock
                                </span>
                              )}
                            </div>

                            {/* Nombre */}
                            <p className="mt-1 truncate text-sm font-semibold leading-tight text-text">
                              {p.nombre}
                            </p>

                            {/* Precio + tachado + descuento */}
                            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span className="text-base font-bold leading-none tabular-nums text-text">
                                ${precioFinal.toLocaleString('es-AR')}
                              </span>
                              {tieneDescuento && (
                                <>
                                  <span className="text-[11px] leading-none text-muted line-through">
                                    ${p.precio.toLocaleString('es-AR')}
                                  </span>
                                  <span className="bg-lime px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#09090B]">
                                    -{p.descuento}%
                                  </span>
                                </>
                              )}
                            </div>

                            {/* Transferencia */}
                            {precioTransferencia !== null && (
                              <p className="mt-1 flex w-fit max-w-full items-baseline gap-1 bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700">
                                <span aria-hidden="true" className="text-primary">
                                  ↳
                                </span>
                                ${precioTransferencia.toLocaleString('es-AR')} transferencia
                              </p>
                            )}
                          </div>
                        </Link>

                        <button
                          type="button"
                          onClick={() => quitar(p.id)}
                          aria-label={`Quitar ${p.nombre} de favoritos`}
                          className="shrink-0 p-1.5 text-muted transition-colors hover:text-primary"
                        >
                          <X size={16} strokeWidth={2} />
                        </button>
                      </li>
                    )
                  }

                  const p = item.data
                  return (
                    <li
                      key={p.id}
                      className="flex items-center gap-2 pr-2 transition-shadow hover:ring-1 hover:ring-inset hover:ring-primary/60"
                    >
                      <Link
                        href="/#proximamente"
                        onClick={onCerrar}
                        className="flex min-w-0 flex-1 items-center gap-3 p-3"
                      >
                        <div className="relative h-16 w-16 shrink-0 bg-white">
                          <Image
                            src={p.imagenUrl}
                            alt=""
                            fill
                            sizes="64px"
                            className="object-contain p-1"
                          />
                        </div>

                        <div className="min-w-0 flex-1 font-medium">
                          <div className="flex items-center gap-1.5 text-[10px] uppercase leading-none tracking-wider">
                            {p.marca && (
                              <span className="truncate font-bold text-primary">
                                {p.marca}
                              </span>
                            )}
                            {p.marca && p.categoria && (
                              <span className="text-primary/40">/</span>
                            )}
                            {p.categoria && (
                              <span className="truncate text-muted">{p.categoria}</span>
                            )}
                            <span className="ml-auto shrink-0 bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">
                              Próximamente
                            </span>
                          </div>

                          <p className="mt-1 truncate text-sm font-semibold leading-tight text-text">
                            {p.nombre}
                          </p>

                          <p className="mt-1 font-mono text-xs text-primary">
                            {p.precioEstimado
                              ? `$${p.precioEstimado.toLocaleString('es-AR')} est.`
                              : p.llegada
                                ? `Llegada: ${p.llegada}`
                                : 'Próximamente'}
                          </p>
                        </div>
                      </Link>

                      <button
                        type="button"
                        onClick={() => quitar(p.id)}
                        aria-label={`Quitar ${p.nombre} de favoritos`}
                        className="shrink-0 p-1.5 text-muted transition-colors hover:text-primary"
                      >
                        <X size={16} strokeWidth={2} />
                      </button>
                    </li>
                  )
                })}

                {cargando && lista.length < cantidad && (
                  <li className="p-3">
                    <div className="h-16 animate-pulse bg-surface" />
                  </li>
                )}
              </ul>

              {error && (
                <p className="border-t border-primary/10 px-4 py-2 font-mono text-xs text-red-500">
                  No pudimos cargar tus favoritos.
                </p>
              )}

              <div className="border-t border-primary/10 p-3">
                <Link
                  href="/favoritos"
                  onClick={onCerrar}
                  className="btn-primary block text-center"
                >
                  Ver todos los favoritos
                </Link>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
