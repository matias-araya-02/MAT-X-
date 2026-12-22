'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, X } from 'lucide-react'
import { useBloqueoScroll } from '@/hooks/useBloqueoScroll'
import { iniciarProgresoNavegacion } from './NavigationProgress'

interface ResultadoProducto {
  id: string
  nombre: string
  slug: string
  precio: number
  precioFinal: number
  descuento: number
  precioTransferencia: number | null
  sinStock: boolean
  categoria: string
  marca: string | null
  imagenUrl: string | null
}

interface Props {
  abierto: boolean
  onCerrar: () => void
}

function ResaltarCoincidencia({ texto, query }: { texto: string; query: string }) {
  const terminos = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  if (terminos.length === 0) return <>{texto}</>

  const regex = new RegExp(`(${terminos.join('|')})`, 'ig')
  const partes = texto.split(regex)

  return (
    <>
      {partes.map((parte, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-accent/80 px-0.5 text-text">
            {parte}
          </mark>
        ) : (
          <span key={i}>{parte}</span>
        )
      )}
    </>
  )
}

export function SearchStrip({ abierto, onCerrar }: Props) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  const [query, setQuery] = useState('')
  const [resultados, setResultados] = useState<ResultadoProducto[]>([])
  const [cargando, setCargando] = useState(false)
  const [buscado, setBuscado] = useState(false)
  const [indiceActivo, setIndiceActivo] = useState(-1)

  // Enfocar input al abrir; limpiar índice al cerrar
  useEffect(() => {
    if (abierto) {
      const id = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(id)
    }
    setIndiceActivo(-1)
  }, [abierto])

  // Mientras está abierta: sin scroll de fondo (igual que el menú y el carrito)
  useBloqueoScroll(abierto)

  // Búsqueda en vivo con debounce y cancelación de requests anteriores
  useEffect(() => {
    if (!abierto) return

    const q = query.trim()
    if (!q) {
      setResultados([])
      setCargando(false)
      setBuscado(false)
      setIndiceActivo(-1)
      return
    }

    const controller = new AbortController()
    setCargando(true)

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/buscar?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error('Error de búsqueda')
        const data = (await res.json()) as { productos?: ResultadoProducto[] }
        setResultados(data.productos ?? [])
        setBuscado(true)
        setIndiceActivo(-1)
      } catch (err) {
        if ((err as { name?: string }).name !== 'AbortError') {
          setResultados([])
          setBuscado(true)
        }
      } finally {
        if (!controller.signal.aborted) setCargando(false)
      }
    }, 180)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [abierto, query])

  const queryLimpia = query.trim()

  function irACatalogo(e?: React.FormEvent) {
    e?.preventDefault()
    if (!queryLimpia) return
    if (indiceActivo >= 0 && resultados[indiceActivo]) {
      const urlDestino = `/productos/${resultados[indiceActivo].slug}`
      onCerrar()
      iniciarProgresoNavegacion(urlDestino)
      router.push(urlDestino)
      return
    }
    const urlDestino = `/productos?q=${encodeURIComponent(queryLimpia)}`
    onCerrar()
    iniciarProgresoNavegacion(urlDestino)
    router.push(urlDestino)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      e.preventDefault()
      onCerrar()
      return
    }
    if (resultados.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndiceActivo((prev) => (prev + 1) % resultados.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndiceActivo((prev) => (prev <= 0 ? resultados.length - 1 : prev - 1))
    }
  }

  // Siempre montado para que la animación de salida funcione; "invisible" lo saca del orden de
  // tabulación y de los lectores de pantalla mientras está cerrado.
  return (
    <>
      {/* Fondo oscuro debajo del header (mismo que los paneles del menú y del carrito) */}
      <div
        data-lenis-prevent
        aria-hidden
        onClick={onCerrar}
        className={`absolute inset-x-0 top-full h-screen bg-zinc-950/40 backdrop-blur-[2px] transition-[opacity,visibility] duration-300 motion-reduce:transition-none ${abierto ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
      />

      {/* Contenedor que recorta lo que está "detrás" del header: la barra sale desde abajo de él */}
      <div
        className={`absolute inset-x-0 top-full transition-[visibility] duration-300 [clip-path:inset(0_-40px_-60px_-40px)] ${abierto ? 'visible' : 'invisible'
          }`}
      >
        <div
          id="navbar-search-strip"
          role="search"
          aria-label="Buscar productos"
          className={`border-t border-dashed border-primary/30 bg-white shadow-[0_14px_30px_-10px_rgba(124,58,237,0.22)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${abierto ? 'translate-y-0' : '-translate-y-full'
            }`}
        >
          <div className="mx-auto w-full max-w-7xl px-4">
            {/* Barra de input */}
            <form onSubmit={irACatalogo} className="flex items-center gap-3 py-3">
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="BUSCAR TECLADOS, AURICULARES, MARCAS..."
                aria-label="Buscar productos en MAT-X"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent font-medium text-sm text-text placeholder:text-muted/80 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />

              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    inputRef.current?.focus()
                  }}
                  className="text-[11px] font-bold uppercase tracking-wider text-muted transition-colors hover:text-primary"
                >
                  Limpiar
                </button>
              )}

              <button
                type="button"
                onClick={onCerrar}
                aria-label="Cerrar búsqueda"
                className="flex items-center gap-1.5 border border-primary/25 px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-muted transition-colors hover:border-primary hover:text-primary"
              >
                <span className="hidden sm:inline">ESC</span>
                <X size={14} strokeWidth={2} />
              </button>
            </form>

            {/* Resultados (solo cuando el usuario escribe) */}
            {queryLimpia && (
              <div
                data-lenis-prevent
                className="max-h-[65vh] overflow-y-auto border-t border-primary/20 pb-4 pt-3"
              >
                {cargando && !buscado ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-6">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 border-b border-primary/20 py-3"
                      >
                        <div className="skeleton-shimmer-neutral h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
                        <div className="flex-1 space-y-2">
                          <div className="skeleton-shimmer-neutral h-4 w-24" />
                          <div className="skeleton-shimmer-neutral h-3 w-44" />
                          <div className="skeleton-shimmer-neutral h-4 w-32" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : resultados.length > 0 ? (
                  <>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-medium text-[11px] uppercase tracking-wider text-muted">
                        Coincidencias {cargando ? '· actualizando...' : ''}
                      </span>
                      <span className="hidden font-medium text-[10px] uppercase tracking-wider text-muted md:inline">
                        ↑ ↓ navegar · Enter ver todo
                      </span>
                    </div>

                    <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-6">
                      {resultados.map((p, i) => {
                        const seleccionado = i === indiceActivo
                        return (
                          <li key={p.id} className="border-b border-primary/20 last:border-b-0">
                            <Link
                              href={`/productos/${p.slug}`}
                              onClick={onCerrar}
                              className={`group flex items-center gap-3 px-2.5 py-3 transition-shadow ${seleccionado
                                  ? 'ring-1 ring-inset ring-primary'
                                  : 'hover:ring-1 hover:ring-inset hover:ring-primary/60'
                                }`}
                            >
                              {/* Imagen */}
                              <div className="relative h-16 w-16 shrink-0 sm:h-20 sm:w-20">
                                {p.imagenUrl ? (
                                  <Image
                                    src={p.imagenUrl}
                                    alt=""
                                    fill
                                    sizes="80px"
                                    className="object-contain"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center bg-surface text-[11px] text-muted">
                                    MAT-X
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1 font-medium">
                                {/* Marca y categoría */}
                                <div className="flex items-center gap-2 text-[10px] uppercase leading-none tracking-wider sm:text-[11px]">
                                  {p.marca && (
                                    <span className="truncate font-bold text-primary">
                                      {p.marca}
                                    </span>
                                  )}
                                  {p.marca && <span className="text-primary/40">/</span>}
                                  <span className="truncate text-muted">{p.categoria}</span>
                                  {p.sinStock && (
                                    <span className="ml-auto shrink-0 bg-zinc-800/80 px-1.5 py-1 text-white">
                                      Sin stock
                                    </span>
                                  )}
                                </div>

                                {/* Nombre */}
                                <p className="mt-1.5 truncate text-sm font-semibold leading-tight text-text sm:text-base">
                                  <ResaltarCoincidencia texto={p.nombre} query={queryLimpia} />
                                </p>

                                {/* Precio, precio anterior y descuento */}
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                                  <span className="text-base font-bold leading-none tabular-nums text-text sm:text-lg">
                                    ${p.precioFinal.toLocaleString('es-AR')}
                                  </span>
                                  {p.descuento > 0 && (
                                    <span className="text-[11px] leading-none text-muted line-through">
                                      ${p.precio.toLocaleString('es-AR')}
                                    </span>
                                  )}
                                  {p.descuento > 0 && (
                                    <span className="bg-lime px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#09090B]">
                                      -{p.descuento}%
                                    </span>
                                  )}
                                </div>

                                {/* Transferencia: mismo chip que las cards y el carrito */}
                                {p.precioTransferencia !== null && (
                                  <p className="mt-1.5 flex w-fit max-w-full items-baseline gap-1 bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700">
                                    <span aria-hidden="true" className="text-primary">↳</span>
                                    ${p.precioTransferencia.toLocaleString('es-AR')} transferencia
                                  </p>
                                )}
                              </div>

                              <ArrowUpRight
                                size={16}
                                strokeWidth={2}
                                className="shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
                              />
                            </Link>
                          </li>
                        )
                      })}
                    </ul>

                    <div className="mt-3 flex justify-end border-t border-primary/20 pt-3">
                      <Link
                        href={`/productos?q=${encodeURIComponent(queryLimpia)}`}
                        onClick={onCerrar}
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary hover:underline"
                      >
                        Ver todos los resultados para &ldquo;{queryLimpia}&rdquo;
                        <ArrowUpRight size={14} />
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-start justify-between gap-3 py-3 sm:flex-row sm:items-center">
                    <p className="font-medium text-xs text-muted">
                      No encontramos productos para &ldquo;{queryLimpia}&rdquo;.
                    </p>
                    <Link
                      href="/productos"
                      onClick={onCerrar}
                      className="inline-flex items-center gap-1 border border-primary px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-white"
                    >
                      Ver todo el catálogo
                      <ArrowUpRight size={13} />
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}