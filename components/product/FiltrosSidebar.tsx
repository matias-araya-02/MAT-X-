'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { iniciarProgresoNavegacion } from '@/components/layout/NavigationProgress'

interface Props {
  categorias: { nombre: string; slug: string; count: number }[]
  marcas: { nombre: string; slug: string; count: number }[]
  condiciones?: { nombre: string; slug: string; count: number }[]
  precioMin: number
  precioMax: number
}

const lista = (v: string | null) => (v ? v.split(',').filter(Boolean) : [])

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <details open className="group border-b border-primary/20 py-4 last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between font-heading text-sm font-bold uppercase tracking-wider [&::-webkit-details-marker]:hidden">
        {titulo}
        <ChevronDown className="h-4 w-4 text-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  )
}

export function FiltrosSidebar({
  categorias,
  marcas,
  condiciones = [],
  precioMin,
  precioMax,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [abierto, setAbierto] = useState(false)
  const cerrarRef = useRef<HTMLButtonElement>(null)

  const categoriasSel = lista(params.get('categoria'))
  const marcasSel = lista(params.get('marca'))
  const condicionesSel = lista(params.get('condicion'))

  const [min, setMin] = useState(params.get('min') ?? '')
  const [max, setMax] = useState(params.get('max') ?? '')

  // Mantiene los inputs de precio sincronizados con la URL (ej: al limpiar filtros)
  useEffect(() => {
    setMin(params.get('min') ?? '')
    setMax(params.get('max') ?? '')
  }, [params])

  const cantidadActivos =
    categoriasSel.length +
    marcasSel.length +
    condicionesSel.length +
    (params.get('min') ? 1 : 0) +
    (params.get('max') ? 1 : 0)

  function navegar(cambios: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString())
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor) next.set(clave, valor)
      else next.delete(clave)
    }
    const qs = next.toString()
    const urlDestino = qs ? `${pathname}?${qs}` : pathname
    iniciarProgresoNavegacion(urlDestino)
    startTransition(() => {
      router.push(urlDestino, { scroll: false })
    })
  }

  function toggle(clave: string, valor: string, actuales: string[]) {
    const nuevos = actuales.includes(valor)
      ? actuales.filter((v) => v !== valor)
      : [...actuales, valor]
    navegar({ [clave]: nuevos.length ? nuevos.join(',') : null })
  }

  function aplicarPrecio() {
    navegar({ min: min || null, max: max || null })
  }

  function limpiar() {
    navegar({ categoria: null, marca: null, condicion: null, min: null, max: null })
  }

  useEffect(() => {
    if (!abierto) return

    const previo = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    const foco = window.setTimeout(() => cerrarRef.current?.focus(), 50)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAbierto(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.clearTimeout(foco)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
      previo?.focus()
    }
  }, [abierto])

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const onChange = () => {
      if (media.matches) setAbierto(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return (
    <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64">
      {/* Botón para mobile */}
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="btn-outline mb-0 flex w-full items-center justify-center gap-2 !py-2 text-sm lg:hidden"
        aria-expanded={abierto}
        aria-controls="filtros-mobile"
      >
        <SlidersHorizontal className="h-4 w-4" />
        Filtros{cantidadActivos > 0 && ` (${cantidadActivos})`}
      </button>

      <div
        aria-hidden
        onClick={() => setAbierto(false)}
        className={`fixed inset-0 z-50 bg-zinc-950/40 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          abierto ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      />

      <div
        id="filtros-mobile"
        role="dialog"
        aria-modal="true"
        aria-label="Filtros de productos"
        className={`fixed inset-y-0 right-0 z-[60] flex w-[85%] max-w-sm flex-col bg-white shadow-2xl transition-[transform,visibility,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:static lg:w-auto lg:max-w-none lg:translate-x-0 lg:visible lg:border lg:border-primary/20 lg:shadow-none ${
          abierto ? 'visible translate-x-0' : 'invisible translate-x-full'
        } ${isPending ? 'opacity-60' : ''}`}
      >
        {/* Header mobile: mismo estilo que el del carrito */}
        <div className="flex shrink-0 items-center justify-between border-b border-primary/20 px-5 py-4 lg:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <h2 className="flex items-center gap-3 text-xl font-bold uppercase leading-none tracking-wide text-text">
              <span aria-hidden className="h-px w-6 bg-primary" />
              Filtros
            </h2>
            {cantidadActivos > 0 && (
              <span className="whitespace-nowrap bg-primary/10 px-2 py-1 text-xs leading-none text-primary">
                {cantidadActivos} {cantidadActivos === 1 ? 'activo' : 'activos'}
              </span>
            )}
          </div>
          <button
            ref={cerrarRef}
            type="button"
            onClick={() => setAbierto(false)}
            aria-label="Cerrar filtros"
            className="-mr-2.5 p-2.5 text-muted transition-colors hover:text-text"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Limpiar (solo mobile y solo si hay filtros activos) */}
        {cantidadActivos > 0 && (
          <div className="shrink-0 border-b border-primary/20 px-5 lg:hidden">
            <button
              type="button"
              onClick={limpiar}
              className="flex min-h-11 items-center font-mono text-xs uppercase tracking-wider text-primary underline-offset-2 hover:underline"
            >
              Limpiar filtros
            </button>
          </div>
        )}

        {/* Header desktop: igual que antes */}
        <div className="card-label hidden shrink-0 items-center justify-between bg-primary px-3 py-1 text-white lg:flex">
          <span>Filtros</span>
          {cantidadActivos > 0 && (
            <button
              type="button"
              onClick={limpiar}
              className="font-mono text-[11px] uppercase tracking-wider text-white underline-offset-2 hover:underline"
            >
              Limpiar
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 lg:flex-none lg:overflow-visible">
          {/* Categoría */}
          {categorias.length > 0 && (
            <Grupo titulo="Categoría">
              <ul className="space-y-2">
                {categorias.map((cat) => (
                  <li key={cat.slug}>
                    <label className="flex cursor-pointer items-center gap-2 font-sans text-sm text-muted transition-colors hover:text-text">
                      <input
                        type="checkbox"
                        checked={categoriasSel.includes(cat.slug)}
                        onChange={() => toggle('categoria', cat.slug, categoriasSel)}
                        className="h-4 w-4 accent-primary"
                      />
                      <span className="flex-1">{cat.nombre}</span>
                      <span className="font-mono text-xs">({cat.count})</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Grupo>
          )}

          {/* Condición */}
          {condiciones.length > 0 && (
            <Grupo titulo="Condición">
              <ul className="space-y-2">
                {condiciones.map((c) => (
                  <li key={c.slug}>
                    <label className="flex cursor-pointer items-center gap-2 font-sans text-sm text-muted transition-colors hover:text-text">
                      <input
                        type="checkbox"
                        checked={condicionesSel.includes(c.slug)}
                        onChange={() => toggle('condicion', c.slug, condicionesSel)}
                        className="h-4 w-4 accent-primary"
                      />
                      <span className="flex-1">{c.nombre}</span>
                      <span className="font-mono text-xs">({c.count})</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Grupo>
          )}

          {/* Marca */}
          {marcas.length > 0 && (
            <Grupo titulo="Marca">
              <ul className="space-y-2">
                {marcas.map((m) => (
                  <li key={m.slug}>
                    <label className="flex cursor-pointer items-center gap-2 font-sans text-sm text-muted transition-colors hover:text-text">
                      <input
                        type="checkbox"
                        checked={marcasSel.includes(m.slug)}
                        onChange={() => toggle('marca', m.slug, marcasSel)}
                        className="h-4 w-4 accent-primary"
                      />
                      <span className="flex-1">{m.nombre}</span>
                      <span className="font-mono text-xs">({m.count})</span>
                    </label>
                  </li>
                ))}
              </ul>
            </Grupo>
          )}

          {/* Precio */}
          <Grupo titulo="Precio">
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                placeholder={`$${precioMin.toLocaleString('es-AR')}`}
                value={min}
                onChange={(e) => setMin(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && aplicarPrecio()}
                aria-label="Precio mínimo"
                className="w-full border border-primary/30 bg-background px-2 py-1.5 font-mono text-xs focus:border-primary focus:outline-none"
              />
              <span className="text-muted">–</span>
              <input
                type="text"
                inputMode="numeric"
                placeholder={`$${precioMax.toLocaleString('es-AR')}`}
                value={max}
                onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && aplicarPrecio()}
                aria-label="Precio máximo"
                className="w-full border border-primary/30 bg-background px-2 py-1.5 font-mono text-xs focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={aplicarPrecio}
              className="btn-outline mt-3 w-full !py-2 text-xs"
            >
              Aplicar
            </button>
          </Grupo>
        </div>
      </div>
    </aside>
  )
}