import type { CSSProperties } from 'react'
import Image from 'next/image'

export interface InfoBannerData {
  imagenUrl: string | null
  overlay: number
  altura: number
  anchoCompleto: boolean
  marquee: boolean
  texto: string | null
}

interface Props {
  banner: InfoBannerData | null
}

export function InfoBanner({ banner }: Props) {
  if (!banner) return null

  const { imagenUrl, overlay, altura, anchoCompleto, marquee, texto } = banner
  const partes = texto
    ? texto
        .split('|')
        .map((t) => t.trim())
        .filter(Boolean)
    : []

  // Repite los mensajes en marquee para que no queden huecos al deslizarse
  const itemsMarquee =
    partes.length > 0 ? [...partes, ...partes, ...partes, ...partes] : []

  const seccion = (
    <section
      aria-label="Información destacada"
      className={`relative flex h-[calc(var(--alto)*0.85)] w-full items-center overflow-hidden md:h-[var(--alto)] ${
        imagenUrl ? 'bg-zinc-900' : 'bg-primary'
      }`}
      style={{ '--alto': `${altura}px` } as CSSProperties}
    >
      {imagenUrl && (
        <Image
          src={imagenUrl}
          alt=""
          fill
          sizes={anchoCompleto ? '100vw' : '(min-width: 1280px) 1280px, 100vw'}
          className="object-cover"
        />
      )}

      {/* Capa oscura sobre el fondo */}
      {imagenUrl && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black"
          style={{ opacity: overlay / 100 }}
        />
      )}

      {/* Texto informativo */}
      {partes.length > 0 &&
        (marquee ? (
          <div className="relative z-10 w-full overflow-hidden">
            <div className="flex whitespace-nowrap animate-marquee">
              <div className="flex items-center font-mono text-xs font-bold uppercase tracking-widest text-white md:text-sm">
                {itemsMarquee.map((frase, i) => (
                  <span key={i} className="flex items-center">
                    {frase}
                    <span className="mx-6 inline-block h-1.5 w-1.5 bg-white" aria-hidden="true" />
                  </span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-white md:text-sm">
              {partes.join(' · ')}
            </p>
          </div>
        ))}
    </section>
  )

  if (anchoCompleto) return <div className="py-8">{seccion}</div>
  return <div className="mx-auto w-full max-w-7xl px-4 py-8">{seccion}</div>
}
