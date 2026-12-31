import type { CSSProperties } from 'react'
import Link from 'next/link'
import { ParallaxImage } from '@/components/home/ParallaxImage'
import { RevealGroup, RevealItem, ScrollReveal } from '@/components/home/ScrollReveal'

interface Banner {
  imagenUrl: string
  overlay: number
  altura: number
  intensidad: number
  anchoCompleto: boolean
  titulo: string | null
  subtitulo: string | null
  botonTexto: string | null
  botonUrl: string | null
}

interface Props {
  banner: Banner | null
}

export function ParallaxBanner({ banner }: Props) {
  if (!banner) return null

  const {
    imagenUrl,
    overlay,
    altura,
    intensidad,
    anchoCompleto,
    titulo,
    subtitulo,
    botonTexto,
    botonUrl,
  } = banner
  const hayBoton = !!(botonTexto && botonUrl)
  const hayTexto = !!(titulo || subtitulo || hayBoton)

  const seccion = (
    <ScrollReveal variant="fade" duration={650}>
      <section
        className="parallax-clip relative h-[clamp(210px,calc(var(--alto)*0.56),290px)] w-full overflow-hidden bg-zinc-900 sm:h-[calc(var(--alto)*0.75)] md:h-[var(--alto)]"
        style={{ '--alto': `${altura}px` } as CSSProperties}
      >
        <ParallaxImage src={imagenUrl} intensidad={intensidad} />

        {/* Capa oscura */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black"
          style={{ opacity: overlay / 100 }}
        />

        {hayTexto && (
          <RevealGroup className="relative z-10 flex h-full flex-col items-center justify-center gap-2.5 px-4 text-center text-white sm:gap-4">
            {titulo && (
              <RevealItem variant="fade-up-sm" delay={60}>
                <h2 className="max-w-3xl font-heading text-xl font-bold uppercase leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)] sm:text-3xl md:text-4xl lg:text-5xl">
                  {titulo}
                </h2>
              </RevealItem>
            )}
            {subtitulo && (
              <RevealItem variant="fade-up-sm" delay={140}>
                <p className="max-w-2xl font-mono text-xs text-white/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.45)] sm:text-sm md:text-base">
                  {subtitulo}
                </p>
              </RevealItem>
            )}
            {hayBoton && (
              <RevealItem variant="fade-up-sm" delay={220}>
                <Link
                  href={botonUrl!}
                  className="btn-primary mt-1 inline-block !px-5 !py-2 text-xs sm:mt-2 sm:!px-8 sm:!py-3 sm:text-sm"
                >
                  {botonTexto}
                </Link>
              </RevealItem>
            )}
          </RevealGroup>
        )}
      </section>
    </ScrollReveal>
  )

  // Alineado con el resto de las secciones, o de borde a borde
  if (anchoCompleto) return <div className="py-4 sm:py-10 md:py-16">{seccion}</div>
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:py-10 md:py-16">{seccion}</div>
  )
}
