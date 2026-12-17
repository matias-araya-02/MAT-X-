'use client'

import { useId, useState } from 'react'
import Image from 'next/image'
import { ChevronDown, Package } from 'lucide-react'

interface Props {
  cantidadTotal: number
  /** URLs de las miniaturas de la cabecera (null = sin imagen) */
  miniaturas: Array<string | null>
  miniaturasExtra: number
  abiertoPorDefecto: boolean
  /** Filas de productos, renderizadas en el servidor */
  children: React.ReactNode
}

export function ProductosColapsables({
  cantidadTotal,
  miniaturas,
  miniaturasExtra,
  abiertoPorDefecto,
  children,
}: Props) {
  const [abierto, setAbierto] = useState(abiertoPorDefecto)
  const panelId = useId()

  return (
    <section className="p-5 font-medium sm:p-6">
      <h2 className="m-0">
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls={panelId}
          className="flex w-full items-center justify-between gap-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs font-bold uppercase tracking-wider text-muted">
            <span aria-hidden className="h-px w-4 bg-primary" />
            Productos consultados
            <span className="bg-primary/10 px-1.5 py-0.5 text-[11px] normal-case tracking-normal text-primary">
              {cantidadTotal} {cantidadTotal === 1 ? 'producto' : 'productos'}
            </span>
          </span>

          <span className="flex shrink-0 items-center gap-2.5">
            {/* Miniaturas: solo con la lista cerrada */}
            {!abierto && (
              <span className="flex items-center gap-1" aria-hidden="true">
                {miniaturas.map((src, i) => (
                  <span
                    key={i}
                    className="relative flex h-8 w-8 items-center justify-center border border-primary/15 bg-white"
                  >
                    {src ? (
                      <Image
                        src={src}
                        alt=""
                        fill
                        sizes="32px"
                        className="object-contain p-0.5"
                      />
                    ) : (
                      <Package size={14} strokeWidth={1.5} className="text-primary/30" />
                    )}
                  </span>
                ))}
                {miniaturasExtra > 0 && (
                  <span className="flex h-8 min-w-8 items-center justify-center border border-primary/15 bg-primary/5 px-1 font-mono text-[11px] font-bold text-primary">
                    +{miniaturasExtra}
                  </span>
                )}
              </span>
            )}

            <span className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-primary">
              <span className="hidden sm:inline">{abierto ? 'Ocultar' : 'Ver detalle'}</span>
              <ChevronDown
                size={16}
                strokeWidth={2}
                aria-hidden="true"
                className={`transition-transform duration-300 motion-reduce:transition-none ${
                  abierto ? 'rotate-180' : ''
                }`}
              />
            </span>
          </span>
        </button>
      </h2>

      {/* Panel: la altura se anima con grid-rows (0fr → 1fr), 300 ms como el carrito */}
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,visibility] duration-300 motion-reduce:transition-none ${
          abierto ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-4">{children}</div>
        </div>
      </div>
    </section>
  )
}