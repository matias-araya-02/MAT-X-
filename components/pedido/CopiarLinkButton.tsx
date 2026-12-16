'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Link2 } from 'lucide-react'

export function CopiarLinkButton() {
  const [copiado, setCopiado] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiado(true)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopiado(false), 2000)
    } catch {
      /* si el navegador bloquea el portapapeles, no hacemos nada */
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      className="inline-flex items-center gap-1.5 border border-primary/25 bg-white px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider text-muted transition-colors hover:border-primary hover:text-primary"
    >
      {copiado ? (
        <>
          <Check size={13} strokeWidth={2.5} className="text-primary" />
          <span className="text-primary">Link copiado</span>
        </>
      ) : (
        <>
          <Link2 size={13} strokeWidth={2} />
          <span>Copiar link</span>
        </>
      )}
    </button>
  )
}
