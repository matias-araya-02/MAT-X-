import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Package } from 'lucide-react'
import { RevealGroup, RevealItem, ScrollReveal } from './ScrollReveal'

interface Categoria {
  id: string
  nombre: string
  slug: string
  descripcion: string | null
  imagenUrl: string | null
  imagenEscala: number
  imagenEscalaMobile: number | null
  _count?: { productos: number }
}

interface Props {
  categorias: Categoria[]
}

// true:  no muestra las categorías sin productos (evita un click a un listado vacío).
// false: las muestra todas (útil mientras cargás el catálogo).
const OCULTAR_CATEGORIAS_VACIAS = true

interface GridLayout {
  grid: string
  horizontalMobile: boolean
  horizontalDesktop: boolean
  grande: boolean
}

// Layout bento según cantidad de categorías (en mobile: 2 cols; en lg: 4 cols)
function getClasesGrid(i: number, total: number): GridLayout {
  const esAnchaMobile = i === 0 || (total >= 2 && total % 2 === 0 && i === total - 1)
  const mobileSpan = esAnchaMobile ? 'col-span-2' : 'col-span-1'

  if (total === 1) {
    return {
      grid: 'col-span-2 lg:col-span-4',
      horizontalMobile: true,
      horizontalDesktop: true,
      grande: true,
    }
  }
  if (total === 2) {
    return {
      grid: 'col-span-2 lg:col-span-2',
      horizontalMobile: true,
      horizontalDesktop: true,
      grande: false,
    }
  }
  if (total === 3) {
    if (i === 0) {
      return {
        grid: 'col-span-2 lg:col-span-2 lg:row-span-2',
        horizontalMobile: false,
        horizontalDesktop: false,
        grande: true,
      }
    }
    return {
      grid: `${mobileSpan} lg:col-span-2`,
      horizontalMobile: false,
      horizontalDesktop: true,
      grande: false,
    }
  }
  if (total === 4) {
    if (i === 0) {
      return {
        grid: 'col-span-2 lg:col-span-2 lg:row-span-2',
        horizontalMobile: false,
        horizontalDesktop: false,
        grande: true,
      }
    }
    if (i === 1) {
      return {
        grid: `${mobileSpan} lg:col-span-2`,
        horizontalMobile: false,
        horizontalDesktop: true,
        grande: false,
      }
    }
    return {
      grid: `${mobileSpan} lg:col-span-1`,
      horizontalMobile: esAnchaMobile,
      horizontalDesktop: false,
      grande: false,
    }
  }
  if (total === 5) {
    if (i === 0) {
      return {
        grid: 'col-span-2 lg:col-span-2 lg:row-span-2',
        horizontalMobile: false,
        horizontalDesktop: false,
        grande: true,
      }
    }
    return {
      grid: `${mobileSpan} lg:col-span-1`,
      horizontalMobile: false,
      horizontalDesktop: false,
      grande: false,
    }
  }

  // 6 o más: patrón principal (grande + ancha + 2 chicas + 2 anchas) + extras en fila normal
  if (i === 0) {
    return {
      grid: 'col-span-2 lg:col-span-2 lg:row-span-2',
      horizontalMobile: false,
      horizontalDesktop: false,
      grande: true,
    }
  }
  if (i === 1) {
    return {
      grid: `${mobileSpan} lg:col-span-2`,
      horizontalMobile: false,
      horizontalDesktop: true,
      grande: false,
    }
  }
  if (i === 2 || i === 3) {
    return {
      grid: `${mobileSpan} lg:col-span-1`,
      horizontalMobile: false,
      horizontalDesktop: false,
      grande: false,
    }
  }
  if (i === 4 || i === 5) {
    return {
      grid: `${mobileSpan} lg:col-span-2`,
      horizontalMobile: esAnchaMobile,
      horizontalDesktop: true,
      grande: false,
    }
  }

  return {
    grid: `${mobileSpan} lg:col-span-1`,
    horizontalMobile: esAnchaMobile,
    horizontalDesktop: false,
    grande: false,
  }
}

function CategoriaCard({
  cat,
  index,
  horizontalMobile,
  horizontalDesktop,
  grande,
}: {
  cat: Categoria
  index: number
} & Omit<GridLayout, 'grid'>) {
  const layoutContenedor = grande
    ? horizontalDesktop
      ? 'min-h-[168px] flex-row items-center justify-between gap-4 lg:min-h-[168px]'
      : 'min-h-[190px] flex-col justify-between gap-3 sm:min-h-[240px] sm:gap-4 lg:min-h-[352px]'
    : horizontalMobile && horizontalDesktop
      ? 'min-h-[144px] flex-row items-center justify-between gap-3 sm:min-h-[168px] sm:gap-4'
      : !horizontalMobile && horizontalDesktop
        ? 'min-h-[188px] flex-col justify-between gap-4 sm:min-h-[192px] lg:min-h-[168px] lg:flex-row lg:items-center'
        : horizontalMobile && !horizontalDesktop
          ? 'min-h-[144px] flex-row items-center justify-between gap-3 sm:min-h-[152px] lg:min-h-0 lg:flex-col lg:items-stretch'
          : 'min-h-[188px] flex-col justify-between gap-4 sm:min-h-[192px] lg:min-h-0 lg:gap-3'

  const layoutInfo = horizontalMobile && horizontalDesktop
    ? 'max-w-[54%] self-start sm:max-w-[50%]'
    : !horizontalMobile && horizontalDesktop
      ? 'lg:max-w-[50%] lg:self-start'
      : horizontalMobile && !horizontalDesktop
        ? 'max-w-[54%] self-start lg:max-w-none lg:self-stretch'
        : ''

  const layoutImagen = grande
    ? horizontalDesktop
      ? 'h-28 w-[44%] shrink-0 sm:h-32 lg:h-36 lg:w-[48%]'
      : 'h-32 w-full flex-1 sm:h-44 lg:h-64'
    : horizontalMobile && horizontalDesktop
      ? 'h-28 w-[44%] shrink-0 sm:h-32 lg:h-36 lg:w-[48%]'
      : !horizontalMobile && horizontalDesktop
        ? 'h-24 w-full flex-1 sm:h-24 lg:h-36 lg:w-[48%] lg:flex-none lg:shrink-0'
        : horizontalMobile && !horizontalDesktop
          ? 'h-28 w-[44%] shrink-0 lg:h-24 lg:w-full lg:flex-1'
          : 'h-24 w-full flex-1 sm:h-24'

  // Desktop: misma lógica de siempre (las tarjetas chicas tienen piso de 92%).
  const escalaDesktop = grande ? cat.imagenEscala : Math.max(cat.imagenEscala, 92)

  // Mobile: si cargaste un valor propio se respeta tal cual (sin piso).
  // Si no hay valor, se usa el de desktop para que todo se vea como antes.
  const escalaMobile = cat.imagenEscalaMobile ?? escalaDesktop

  return (
    <Link
      href={`/productos?categoria=${cat.slug}`}
      className={`group relative flex h-full w-full overflow-hidden border border-primary/20 bg-white p-3.5 transition-all duration-150 hover:-translate-x-1 hover:-translate-y-1 hover:border-primary hover:shadow-[4px_4px_0_0_#7c3aed] focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:p-5 ${layoutContenedor}`}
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
        className="absolute right-3 top-3 z-10 text-primary/40 transition-all duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary sm:right-4 sm:top-4"
      />

      {/* Info */}
      <div className={`relative z-10 min-w-0 ${layoutInfo}`}>
        <div className="mb-1.5 flex items-center gap-2 pr-6 sm:mb-2">
          <span className="h-[3px] w-5 bg-primary" />
          <span className="font-mono text-[11px] text-primary/70">
            {String(index + 1).padStart(2, '0')}
          </span>
        </div>

        <h3
          className={`font-heading font-bold uppercase leading-tight tracking-normal text-text sm:tracking-wide ${grande ? 'text-lg sm:text-xl lg:text-2xl' : 'text-[13px] sm:text-base lg:text-lg'
            }`}
        >
          {cat.nombre}
        </h3>
      </div>

      {/* Imagen */}
      <div className={`relative z-10 flex items-center justify-center ${layoutImagen}`}>
        {cat.imagenUrl ? (
          <div
            className="relative h-[var(--escala-mob)] w-[var(--escala-mob)] transition-transform duration-500 group-hover:scale-105 lg:h-[var(--escala-desk)] lg:w-[var(--escala-desk)]"
            style={
              {
                '--escala-mob': `${escalaMobile}%`,
                '--escala-desk': `${escalaDesktop}%`,
              } as CSSProperties
            }
          >
            <Image
              src={cat.imagenUrl}
              alt=""
              fill
              unoptimized={cat.imagenUrl.endsWith('.svg')}
              sizes={
                grande
                  ? '(min-width: 1280px) 580px, (min-width: 1024px) 50vw, 100vw'
                  : horizontalDesktop
                    ? '(min-width: 1280px) 280px, 50vw'
                    : '(min-width: 1280px) 260px, 50vw'
              }
              className="object-contain"
            />
          </div>
        ) : (
          <Package
            size={grande ? 48 : 40}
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
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-16">
      <ScrollReveal variant="fade-up-sm">
        <h2 className="mb-6 font-heading text-xl font-bold uppercase leading-none sm:mb-8 sm:text-3xl md:text-4xl">
          Categorías
        </h2>
      </ScrollReveal>

      <RevealGroup className="grid grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[210px] lg:grid-cols-4">
        {visibles.map((cat, i) => {
          const layout = getClasesGrid(i, visibles.length)
          return (
            <RevealItem
              key={cat.id}
              variant="fade-up"
              delay={Math.min(i, 6) * 65}
              className={`${layout.grid} flex`}
            >
              <CategoriaCard
                cat={cat}
                index={i}
                horizontalMobile={layout.horizontalMobile}
                horizontalDesktop={layout.horizontalDesktop}
                grande={layout.grande}
              />
            </RevealItem>
          )
        })}
      </RevealGroup>
    </section>
  )
}