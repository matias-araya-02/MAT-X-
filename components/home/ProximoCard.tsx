import Image from 'next/image'
import { Bell, CalendarDays } from 'lucide-react'
import { FavoritoButton } from '@/components/product/FavoritoButton'

export interface ProximoData {
  id: string
  nombre: string
  categoria: string | null
  marca: string | null
  llegada: string | null
  precioEstimado: number | null
  imagenUrl: string
}

interface Props {
  item: ProximoData
  /** Link de WhatsApp para pedir que avisen (null si no hay número configurado) */
  href: string | null
}

// Misma estructura que ProductCard, pero sin carrito: el botón consulta por WhatsApp
export function ProximoCard({ item, href }: Props) {
  return (
    <div className="product-card group relative flex h-full w-full flex-col bg-white">
      {item.categoria && (
        <div className="card-label truncate px-2.5 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs">
          {item.categoria}
        </div>
      )}

      <div className="relative aspect-square bg-white">
        <Image
          src={item.imagenUrl}
          alt={item.nombre}
          fill
          className="object-contain p-2.5 sm:p-4"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
        />
      </div>

      <div className="flex flex-col gap-2 px-2.5 sm:gap-3 sm:px-4">
        {item.marca && (
          <p className="font-mono text-[10px] font-bold uppercase leading-none tracking-wider text-primary sm:text-[13px]">
            {item.marca}
          </p>
        )}

        <h3 className="font-heading text-[13px] font-bold leading-tight sm:text-base">
          {item.nombre}
        </h3>

        {item.precioEstimado ? (
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:gap-x-2">
            <span className="font-sans text-base font-bold leading-none text-text sm:text-2xl">
              ${item.precioEstimado.toLocaleString('es-AR')}
            </span>
            <span className="font-mono text-[11px] leading-none text-muted sm:text-sm">
              estimado
            </span>
          </div>
        ) : null}

        {item.llegada && (
          <p className="flex items-center gap-1 font-mono text-[11px] leading-snug text-primary sm:gap-1.5 sm:text-[15px]">
            <CalendarDays
              size={16}
              aria-hidden="true"
              className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4"
            />
            <span>Llegada: {item.llegada}</span>
          </p>
        )}
      </div>

      <div
        className={`absolute right-1.5 z-10 sm:right-2 ${
          item.categoria ? 'top-7 sm:top-8' : 'top-1.5 sm:top-2'
        }`}
      >
        <FavoritoButton productoId={item.id} nombre={item.nombre} />
      </div>

      <div className="mt-auto shrink-0 px-2.5 pb-2.5 pt-3 sm:px-4 sm:pb-4 sm:pt-3">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Avisame cuando llegue ${item.nombre}`}
            className="btn-cart gap-1.5"
          >
            <Bell size={13} strokeWidth={2.25} aria-hidden="true" className="shrink-0 sm:hidden" />
            <span className="sm:hidden">Avisame</span>
            <span className="hidden sm:inline">Avisame cuando llegue</span>
          </a>
        ) : (
          <span aria-disabled="true" className="btn-cart pointer-events-none opacity-60">
            Próximamente
          </span>
        )}
      </div>
    </div>
  )
}
