import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Package } from 'lucide-react'

interface Categoria {
  id: string
  nombre: string
  slug: string
  descripcion: string | null
  imagenUrl: string | null
  imagenEscala: number
  _count?: { productos: number }
}

interface Props {
  categorias: Categoria[]
}

// true:  no muestra las categorías sin productos (evita un click a un listado vacío).
// false: las muestra todas (útil mientras cargás el catálogo).
const OCULTAR_CATEGORIAS_VACIAS = true

// Layout bento según cantidad de categorías (en lg: grilla de 4 columnas)
function getClasesGrid(i: number, total: number): { grid: string; horizontal: boolean; grande: boolean } {
  // Mobile: primera card ocupa todo el ancho; si total es par (>=2), la última también para no dejar huecos
  const mobileSpan =
    i === 0 || (total >= 2 && total % 2 === 0 && i === total - 1) ? 'col-span-2' : 'col-span-1'

  if (total === 1) {
    return { grid: 'col-span-2 lg:col-span-4', horizontal: true, grande: true }
  }
  if (total === 2) {
    return { grid: 'col-span-2 lg:col-span-2', horizontal: true, grande: false }
  }
  if (total === 3) {
    if (i === 0) return { grid: 'col-span-2 lg:col-span-2 lg:row-span-2', horizontal: false, grande: true }
    return { grid: `${mobileSpan} lg:col-span-2`, horizontal: true, grande: false }
  }
  if (total === 4) {
    if (i === 0) return { grid: 'col-span-2 lg:col-span-2 lg:row-span-2', horizontal: false, grande: true }
    if (i === 1) return { grid: `${mobileSpan} lg:col-span-2`, horizontal: true, grande: false }
    return { grid: `${mobileSpan} lg:col-span-1`, horizontal: false, grande: false }
  }
  if (total === 5) {
    if (i === 0) return { grid: 'col-span-2 lg:col-span-2 lg:row-span-2', horizontal: false, grande: true }
    return { grid: `${mobileSpan} lg:col-span-1`, horizontal: false, grande: false }
  }

  // 6 o más: patrón principal (grande + ancha + 2 chicas + 2 anchas) + extras en fila normal
  if (i === 0) return { grid: 'col-span-2 lg:col-span-2 lg:row-span-2', horizontal: false, grande: true }
  if (i === 1) return { grid: `${mobileSpan} lg:col-span-2`, horizontal: true, grande: false }
  if (i === 2 || i === 3) return { grid: `${mobileSpan} lg:col-span-1`, horizontal: false, grande: false }
  if (i === 4 || i === 5) return { grid: `${mobileSpan} lg:col-span-2`, horizontal: true, grande: false }

  return { grid: `${mobileSpan} lg:col-span-1`, horizontal: false, grande: false }
}

function CategoriaCard({
  cat,
  index,
  grid,
  horizontal,
  grande,
}: {
  cat: Categoria
  index: number
  grid: string
  horizontal: boolean
  grande: boolean
}) {
  const cantidad = cat._count?.productos ?? 0

  return (
    <Link
      href={`/productos?categoria=${cat.slug}`}
      className={`${grid} group relative flex overflow-hidden border border-primary/20 bg-white p-5 transition-all duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:border-primary hover:shadow-[4px_4px_0_0_#7c3aed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${horizontal
        ? 'min-h-[168px] flex-row items-center justify-between gap-4'
        : grande
          ? 'min-h-[240px] flex-col justify-between gap-4 lg:min-h-[352px]'
          : 'min-h-[180px] flex-col justify-between gap-3 lg:min-h-0'
        }`}
    >
      {/* Difuminado violeta suave detrás */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -right-10 h-44 w-44 rounded-full bg-primary/15 blur-3xl transition-transform duration-500 group-hover:scale-125"
      />

      {/* Flecha arriba a la derecha */}
      <ArrowUpRight
        size={18}
        aria-hidden="true"
        className="absolute right-4 top-4 z-10 text-primary/40 transition-all duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
      />

      {/* Info */}
      <div className={`relative z-10 ${horizontal ? 'max-w-[50%] self-start' : 'pr-6'}`}>
        <div className="mb-2 flex items-center gap-2">
          <span className="h-[3px] w-5 bg-primary" />
          <span className="font-mono text-[11px] text-primary/70">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <h3
          className={`font-heading font-bold uppercase leading-tight tracking-wide text-text ${grande ? 'text-xl lg:text-2xl' : 'text-base lg:text-lg'
            }`}
        >
          {cat.nombre}
        </h3>

        {cantidad > 0 && (
          <p className="mt-1 font-mono text-[13px] text-zinc-600">
            {cantidad} {cantidad === 1 ? 'producto' : 'productos'}
          </p>
        )}
      </div>

      {/* Imagen */}
      <div
        className={`relative z-10 flex items-center justify-center ${horizontal
          ? 'h-32 w-[48%] shrink-0 lg:h-36'
          : grande
            ? 'h-44 w-full flex-1 lg:h-64'
            : 'h-24 w-full flex-1'
          }`}
      >
        {cat.imagenUrl ? (
          <div
            className="relative transition-transform duration-500 group-hover:scale-105"
            style={{ width: `${cat.imagenEscala}%`, height: `${cat.imagenEscala}%` }}
          >
            <Image
              src={cat.imagenUrl}
              alt=""
              fill
              unoptimized={cat.imagenUrl.endsWith('.svg')}
              sizes={
                grande
                  ? '(min-width: 1280px) 580px, (min-width: 1024px) 50vw, 100vw'
                  : horizontal
                    ? '(min-width: 1280px) 280px, 50vw'
                    : '(min-width: 1280px) 260px, 50vw'
              }
              className="object-contain"
            />
          </div>
        ) : (
          <Package
            size={grande ? 52 : 36}
            strokeWidth={1.25}
            aria-hidden="true"
            className="text-primary/35 transition-transform duration-300 group-hover:scale-110"
          />
        )}
      </div>
    </Link>
  )
}

export function CategoryGrid({ categorias }: Props) {
  // Solo se filtra si la página manda el conteo de productos de cada categoría
  const hayConteo = categorias.some((c) => c._count !== undefined)
  const visibles =
    OCULTAR_CATEGORIAS_VACIAS && hayConteo
      ? categorias.filter((c) => (c._count?.productos ?? 0) > 0)
      : categorias

  if (visibles.length === 0) return null

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-16">
      <h2 className="mb-8 font-heading text-3xl font-bold uppercase md:text-4xl">
        Categorías
      </h2>

      <div className="grid grid-cols-2 gap-4 lg:auto-rows-[168px] lg:grid-cols-4">
        {visibles.map((cat, i) => {
          const layout = getClasesGrid(i, visibles.length)
          return (
            <CategoriaCard
              key={cat.id}
              cat={cat}
              index={i}
              grid={layout.grid}
              horizontal={layout.horizontal}
              grande={layout.grande}
            />
          )
        })}
      </div>
    </section>
  )
} 