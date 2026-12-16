'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'

interface Props {
    texto: string
    label?: string
    labelCopiado?: string
}

export function CopiarTextoButton({
    texto,
    label = 'Copiar',
    labelCopiado = 'Copiado',
}: Props) {
    const [copiado, setCopiado] = useState(false)
    const timerRef = useRef<number | null>(null)

    useEffect(() => {
        return () => {
            if (timerRef.current) window.clearTimeout(timerRef.current)
        }
    }, [])

    async function copiar() {
        try {
            await navigator.clipboard.writeText(texto)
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
            className="inline-flex shrink-0 items-center gap-1.5 border border-primary/25 bg-white px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:border-primary hover:text-primary"
        >
            {copiado ? (
                <>
                    <Check size={13} strokeWidth={2.5} className="text-primary" />
                    <span className="text-primary">{labelCopiado}</span>
                </>
            ) : (
                <>
                    <Copy size={13} strokeWidth={2} />
                    <span>{label}</span>
                </>
            )}
        </button>
    )
}