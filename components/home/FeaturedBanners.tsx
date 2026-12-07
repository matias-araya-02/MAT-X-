import Image from 'next/image'
import Link from 'next/link'
import { FeaturedBannersArc, type FeaturedBannerItem } from './FeaturedBannersArc'

interface Props {
  items: FeaturedBannerItem[]
}

export function FeaturedBanners({ items }: Props) {
  if (items.length === 0) return null

  return (
    <section
      aria-label="Destacados"
      className="mx-auto w-full max-w-7xl px-4 py-6 md:py-16"
    >
      <h2 className="mb-3 text-center font-heading text-xl font-bold uppercase leading-none sm:mb-6 sm:text-3xl md:mb-8 md:text-left md:text-4xl">
        Destacados
      </h2>

      {/* Mobile: carrusel curvo en cinta 2D */}
      <FeaturedBannersArc items={items} />

      {/* Desktop: grilla de 3 columnas */}
      <div className="hidden md:grid md:grid-cols-3 md:gap-4">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/productos/${item.producto.slug}`}
            aria-label={`Ver ${item.producto.nombre}`}
            className="group relative block aspect-[3/4] overflow-hidden bg-zinc-900"
          >
            <Image
              src={item.imagenUrl}
              alt={item.producto.nombre}
              fill
              sizes="(min-width: 1280px) 416px, 33vw"
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
            {item.descripcion && (
              <p className="pointer-events-none absolute inset-x-0 bottom-0 z-10 p-5 text-left font-mono text-lg leading-snug text-white">
                {item.descripcion}
              </p>
            )}
          </Link>
        ))}
      </div>
    </section>
  )
}