import Image from 'next/image'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { RevealGroup, RevealItem } from './ScrollReveal'

export interface ShowcaseBannerData {
  etiqueta: string | null
  titulo: string
  palabraFondo: string | null
  descripcion: string | null
  items: string[]
  botonTexto: string | null
  botonUrl: string | null
  imagenUrl: string | null
  imagenEscala?: number
}

interface Props {
  banner: ShowcaseBannerData | null
}

const esExterno = (url: string) => /^https?:\/\//i.test(url)

export function ShowcaseBanner({ banner }: Props) {
  if (!banner) return null

  const botonClassName =
    'btn-outline inline-flex items-center justify-center !px-5 !py-2 text-xs md:!px-7 md:!py-3 md:text-sm'

  const botonDelay = 180 + Math.min(banner.items.length, 6) * 50 + 40

  return (
    <section
      aria-label={banner.titulo}
      className="relative w-full overflow-hidden bg-white text-text"
    >
      <RevealGroup className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-6 px-4 py-10 md:grid-cols-2 md:gap-10 md:py-16 lg:py-24">
        {/* Columna izquierda: texto y bullets */}
        <div className="max-w-lg space-y-3.5 md:space-y-5">
          {banner.etiqueta && (
            <RevealItem variant="fade-up-sm" delay={0}>
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-primary sm:text-xs">
                {banner.etiqueta}
              </p>
            </RevealItem>
          )}

          <RevealItem variant="fade-up-sm" delay={70}>
            <h2 className="font-heading text-2xl font-bold uppercase leading-tight tracking-tight text-text sm:text-4xl md:text-5xl">
              {banner.titulo}
            </h2>
          </RevealItem>

          {banner.descripcion && (
            <RevealItem variant="fade-up-sm" delay={140}>
              <p className="font-sans text-sm leading-relaxed text-muted md:text-base">
                {banner.descripcion}
              </p>
            </RevealItem>
          )}

          {banner.items.length > 0 && (
            <ul className="space-y-2 pt-0.5 md:space-y-2.5 md:pt-1">
              {banner.items.map((texto, i) => (
                <RevealItem
                  key={`${i}-${texto}`}
                  as="li"
                  variant="fade-up-sm"
                  delay={180 + Math.min(i, 6) * 50}
                  className="flex items-center gap-2.5 font-mono text-xs text-text sm:text-sm"
                >
                  <Check
                    size={15}
                    strokeWidth={2.5}
                    aria-hidden="true"
                    className="shrink-0 text-primary"
                  />
                  <span>{texto}</span>
                </RevealItem>
              ))}
            </ul>
          )}

          {banner.botonTexto && banner.botonUrl && (
            <RevealItem variant="fade-up-sm" delay={botonDelay} className="pt-2 md:pt-3">
              {esExterno(banner.botonUrl) ? (
                <a
                  href={banner.botonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={botonClassName}
                >
                  {banner.botonTexto}
                </a>
              ) : (
                <Link href={banner.botonUrl} className={botonClassName}>
                  {banner.botonTexto}
                </Link>
              )}
            </RevealItem>
          )}
        </div>

        {/* Columna derecha: imagen del producto (arriba en mobile) */}
        {banner.imagenUrl && (
          <RevealItem
            variant="scale"
            delay={100}
            duration={780}
            className="relative order-first mx-auto flex h-48 w-full max-w-lg items-center justify-center sm:h-64 md:order-last md:h-80 lg:h-96"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute h-[135%] w-[135%] bg-[radial-gradient(closest-side,rgba(124,58,237,0.38)_0%,rgba(124,58,237,0.22)_45%,rgba(124,58,237,0.08)_72%,transparent_100%)]"
            />
            <div
              className="relative h-full w-full"
              style={{
                transform:
                  (banner.imagenEscala ?? 100) !== 100
                    ? `scale(${(banner.imagenEscala ?? 100) / 100})`
                    : undefined,
              }}
            >
              <Image
                src={banner.imagenUrl}
                alt={banner.titulo}
                fill
                sizes="(min-width: 1024px) 512px, (min-width: 768px) 45vw, 90vw"
                className="object-contain drop-shadow-[0_18px_28px_rgba(124,58,237,0.18)]"
              />
            </div>
          </RevealItem>
        )}
      </RevealGroup>
    </section>
  )
}