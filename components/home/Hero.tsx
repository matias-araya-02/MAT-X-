import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { HeroShowcase, type HeroSlideData } from './HeroShowcase'
import { ScrollLink } from './ScrollLink'

// Difuminado violeta que sube desde el borde inferior del hero.
// INTENSIDAD: de 0 a 1 (0 = sin difuminado). ALTURA: hasta dónde llega, en % del alto del hero.
const DIFUMINADO_INFERIOR_INTENSIDAD = 0.16
const DIFUMINADO_INFERIOR_ALTURA = 75

// Degradado original de la esquina superior derecha.
// 0 = desactivado (la parte de arriba queda blanca). El valor original era 0.12.
const ESQUINA_SUPERIOR_DERECHA_INTENSIDAD = 0

interface Props {
  slides?: HeroSlideData[]
}

export function Hero({ slides = [] }: Props) {
  const conSlides = slides.length > 0

  return (
    <section
      className="
        relative overflow-hidden
        min-h-[calc(100svh-5.5rem)] max-sm:flex max-sm:flex-col max-sm:justify-center
        sm:min-h-0 lg:min-h-[calc(100svh-6rem)]
      "
    >
      {/*
        En celular el hero ocupa la pantalla menos el header (4rem) y deja asomar ~1.5rem
        de la sección siguiente (por eso 5.5rem). Si tu header mide distinto, ajustá ese valor.
      */}

      {/* Degradado violeta en la esquina superior derecha (desactivado por defecto) */}
      {ESQUINA_SUPERIOR_DERECHA_INTENSIDAD > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at top right, rgba(124,58,237,${ESQUINA_SUPERIOR_DERECHA_INTENSIDAD}), transparent 60%)`,
          }}
        />
      )}

      {/* Difuminado violeta desde la parte inferior hacia arriba */}
      {DIFUMINADO_INFERIOR_INTENSIDAD > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(to top, rgba(124,58,237,${DIFUMINADO_INFERIOR_INTENSIDAD}) 0%, rgba(124,58,237,${(
              DIFUMINADO_INFERIOR_INTENSIDAD * 0.4
            ).toFixed(3)}) 40%, transparent ${DIFUMINADO_INFERIOR_ALTURA}%)`,
          }}
        />
      )}

      <div className="container relative mx-auto w-full px-4 pb-4 pt-6 sm:py-12 md:pb-24 md:pt-16">
        <div
          className={
            conSlides
              ? 'grid items-center gap-4 sm:gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-8'
              : ''
          }
        >
          <div>
            {/* Eyebrow: línea con texto, igual en celular y en desktop */}
            <p className="mb-4 flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-primary sm:mb-6 sm:gap-4 sm:text-xs">
              <span aria-hidden className="h-px w-8 bg-primary sm:w-10" />
              Nuevos ingresos
            </p>

            {/* Con producto a la derecha el título se achica en pantallas medianas para que entre */}
            <h1
              className={`font-heading text-[clamp(2.25rem,12vw,3.5rem)] font-bold uppercase leading-[0.95] sm:text-6xl sm:leading-none ${conSlides
                ? 'md:text-8xl lg:text-6xl xl:text-7xl 2xl:text-8xl'
                : 'md:text-8xl'
                }`}
            >
              Subí el nivel
              <br />
              <span className="text-primary">de tu setup</span>
            </h1>

            {/* Texto corto en celular, completo desde sm */}
            <p className="mt-3 max-w-xl font-mono text-sm text-muted sm:mt-6 md:text-base">
              <span className="sm:hidden">Pedí por WhatsApp y enviamos a todo el país.</span>
              <span className="hidden sm:inline">
                Teclados, auriculares, cables y controladoras para gamers.
                Pedí por WhatsApp y coordinamos el envío a todo el país.
              </span>
            </p>

            {/* Celular: botón compacto + link de texto al lado. Desde sm: dos botones como siempre */}
            <div className="mt-5 flex items-center gap-5 sm:mt-10 sm:gap-4">
              <Link
                href="/productos"
                className="btn-primary inline-flex min-h-[44px] items-center justify-center gap-3 whitespace-nowrap !px-5 text-sm sm:min-h-0 sm:!px-6 sm:text-base"
              >
                Ver productos
                <ArrowRight size={16} aria-hidden className="sm:hidden" />
              </Link>

              {/* Celular: link de texto */}
              <ScrollLink
                href="#mas-vendidos"
                className="py-3 font-mono text-xs font-medium uppercase tracking-widest text-primary underline underline-offset-4 sm:hidden"
              >
                Más vendidos
              </ScrollLink>

              {/* Desde sm: botón de siempre */}
              <ScrollLink
                href="#mas-vendidos"
                className="btn-outline hidden min-w-0 items-center justify-center whitespace-nowrap text-center sm:flex sm:!px-6 sm:text-base"
              >
                Más vendidos
              </ScrollLink>
            </div>
          </div>

          {/* En celular el showcase sale del padding para usar todo el ancho de la pantalla */}
          {conSlides && (
            <div className="-mx-4 sm:mx-0">
              <HeroShowcase slides={slides} />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}