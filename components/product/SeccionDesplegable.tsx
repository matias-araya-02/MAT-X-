'use client'

import { useId, useState } from 'react'
import { ChevronDown } from 'lucide-react'

interface Props {
  titulo: string
  abiertoPorDefecto?: boolean
  children: React.ReactNode
}

export function SeccionDesplegable({
  titulo,
  abiertoPorDefecto = true,
  children,
}: Props) {
  const [abierto, setAbierto] = useState(abiertoPorDefecto)
  const panelId = useId()

  return (
    <div className="border-b border-primary/20">
      <h2 className="m-0">
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          aria-controls={panelId}
          className="group flex w-full items-center justify-between gap-3 py-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:py-6"
        >
          <span className="flex items-center gap-2 text-xl font-bold uppercase leading-none transition-colors group-hover:text-primary sm:gap-3 sm:text-2xl">
            <span aria-hidden className="h-px w-5 shrink-0 bg-primary sm:w-8" />
            {titulo}
          </span>

          <span className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-primary">
            <span className="hidden sm:inline">{abierto ? 'Ocultar' : 'Ver'}</span>
            <ChevronDown
              size={18}
              strokeWidth={2}
              aria-hidden="true"
              className={`transition-transform duration-300 motion-reduce:transition-none ${
                abierto ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>
      </h2>

      {/* Panel: animación de altura con grid-rows (0fr → 1fr), 300 ms */}
      <div
        id={panelId}
        className={`grid transition-[grid-template-rows,visibility] duration-300 motion-reduce:transition-none ${
          abierto ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pb-6 pt-1 sm:pb-8">{children}</div>
        </div>
      </div>
    </div>
  )
}
