import Image from 'next/image'
import Link from 'next/link'
import { Check } from 'lucide-react'

export interface ShowcaseBannerData {
  etiqueta: string | null
  titulo: string
  palabraFondo: string | null
  descripcion: string | null
  items: string[]
  botonTexto: string | null
  botonUrl: string | null
  imagenUrl: string | null
}

interface Props {
  banner: ShowcaseBannerData | null
}

const esExterno = (url: string) => /^https?:\/\//i.test(url)

export function ShowcaseBanner({ banner }: Props) {
  if (!banner) return null

  return (
    <section
      aria-label={banner.titulo}
      className="relative w-full overflow-hidden bg-gradient-to-b from-white via-[#f3efff] to-white text-text"
    >
      {/* Palabra gigante sutil de fondo */}
      {banner.palabraFondo && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center font-heading text-[16vw] font-bold uppercase tracking-wider text-primary/[0.06] lg:text-[13rem]"
        >
          {banner.palabraFondo}
        </span>
      )}

      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-16 md:grid-cols-2 lg:py-24">
        {/* Columna izquierda: texto y bullets */}
        <div className="max-w-lg space-y-5">
          {banner.etiqueta && (
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
              {banner.etiqueta}
            </p>
          )}

          <h2 className="font-heading text-4xl font-bold uppercase tracking-tight text-text md:text-5xl">
            {banner.titulo}
          </h2>

          {banner.descripcion && (
            <p className="font-sans text-sm leading-relaxed text-muted md:text-base">
              {banner.descripcion}
            </p>
          )}

          {banner.items.length > 0 && (
            <ul className="space-y-2.5 pt-1">
              {banner.items.map((texto, i) => (
                <li
                  key={`${i}-${texto}`}
                  className="flex items-center gap-2.5 font-mono text-xs text-text sm:text-sm"
                >
                  <Check
                    size={15}
                    strokeWidth={2.5}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                  <span>{texto}</span>
                </li>
              ))}
            </ul>
          )}

          {banner.botonTexto && banner.botonUrl && (
            <div className="pt-3">
              {esExterno(banner.botonUrl) ? (
                <a
                  href={banner.botonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline inline-flex items-center justify-center !px-7"
                >
                  {banner.botonTexto}
                </a>
              ) : (
                <Link
                  href={banner.botonUrl}
                  className="btn-outline inline-flex items-center justify-center !px-7"
                >
                  {banner.botonTexto}
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Columna derecha: imagen del producto */}
        {banner.imagenUrl && (
          <div className="relative mx-auto flex h-64 w-full max-w-lg items-center justify-center md:h-80 lg:h-96">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-56 w-56 rounded-full bg-primary/20 blur-3xl"
            />
            <Image
              src={banner.imagenUrl}
              alt={banner.titulo}
              fill
              sizes="(min-width: 1024px) 512px, (min-width: 768px) 45vw, 90vw"
              className="object-contain drop-shadow-[0_18px_28px_rgba(124,58,237,0.18)]"
            />
          </div>
        )}
      </div>
    </section>
  )
}
