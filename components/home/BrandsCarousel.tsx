import Image from 'next/image'
import Link from 'next/link'
import { ScrollReveal } from './ScrollReveal'

interface MarcaLogo {
  id: string
  nombre: string
  slug: string
  logoUrl: string
  logoEscala?: number
}

interface Props {
  marcas: MarcaLogo[]
}

// Cantidad mínima de logos por "mitad" del carril, para que siempre llene el ancho
const MIN_ITEMS = 8

export function BrandsCarousel({ marcas }: Props) {
  if (marcas.length === 0) return null

  // Repite la lista hasta llegar al mínimo
  const repeticiones = Math.ceil(MIN_ITEMS / marcas.length)
  const base = Array.from({ length: repeticiones }, () => marcas).flat()

  // ~5s por logo: velocidad pareja sin importar cuántas marcas haya
  const duracion = Math.max(20, base.length * 5)

  // El carril tiene dos mitades idénticas; el marquee se desplaza -50% y vuelve a empezar
  const renderMitad = (duplicada: boolean) => (
    <ul aria-hidden={duplicada || undefined} className="flex shrink-0 items-center">
      {base.map((m, i) => (
        <li key={`${m.id}-${i}`} className="px-2 sm:px-6 md:px-8">
          <Link
            href={`/productos?marca=${m.slug}`}
            tabIndex={duplicada ? -1 : undefined}
            aria-label={duplicada ? undefined : `Ver productos de ${m.nombre}`}
            className="group relative flex h-20 w-36 items-center justify-center sm:h-28 sm:w-72 md:h-32 md:w-80"
          >
            <div
              className="relative transition-transform duration-300 group-hover:scale-105"
              style={{
                width: `${m.logoEscala ?? 90}%`,
                height: `${m.logoEscala ?? 90}%`,
              }}
            >
              <Image
                src={m.logoUrl}
                alt={duplicada ? '' : m.nombre}
                fill
                unoptimized={m.logoUrl.endsWith('.svg')}
                sizes="(min-width: 768px) 320px, (min-width: 640px) 288px, 176px"
                className="object-contain opacity-60 grayscale transition duration-300 group-hover:opacity-100 group-hover:grayscale-0"
              />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-6 sm:py-12 md:py-16">
      <ScrollReveal variant="fade-up-sm">
        <h2 className="mb-5 font-heading text-xl font-bold uppercase leading-none sm:mb-8 sm:text-3xl md:text-4xl">
          Marcas
        </h2>
      </ScrollReveal>

      <ScrollReveal variant="fade" delay={90} duration={650} className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-background to-transparent sm:w-[8%]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-background to-transparent sm:w-[8%]"
        />
        <div
          className="flex w-max animate-marquee hover:[animation-play-state:paused] focus-within:[animation-play-state:paused] motion-reduce:animate-none"
          style={{ animationDuration: `${duracion}s` }}
        >
          {renderMitad(false)}
          {renderMitad(true)}
        </div>
      </ScrollReveal>
    </section>
  )
}
