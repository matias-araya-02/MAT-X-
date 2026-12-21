'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { iniciarProgresoNavegacion } from '@/components/layout/NavigationProgress'

const OPCIONES = [
    { valor: 'recientes', label: 'Más recientes' },
    { valor: 'precio-asc', label: 'Menor precio' },
    { valor: 'precio-desc', label: 'Mayor precio' },
]

export function OrdenSelect({ valor }: { valor: string }) {
    const router = useRouter()
    const pathname = usePathname()
    const params = useSearchParams()
    const [, startTransition] = useTransition()

    function cambiar(nuevo: string) {
        const next = new URLSearchParams(params.toString())
        if (nuevo === 'recientes') next.delete('orden')
        else next.set('orden', nuevo)
        const qs = next.toString()
        const urlDestino = qs ? `${pathname}?${qs}` : pathname
        iniciarProgresoNavegacion(urlDestino)
        startTransition(() => {
            router.push(urlDestino, { scroll: false })
        })
    }

    return (
        <label className="flex shrink-0 items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
            <span className="max-[420px]:sr-only">Ordenar por</span>
            <select
                value={valor}
                onChange={(e) => cambiar(e.target.value)}
                className="border border-primary/30 bg-background px-3 py-2 font-mono text-xs uppercase tracking-wider text-text focus:border-primary focus:outline-none"
            >
                {OPCIONES.map((o) => (
                    <option key={o.valor} value={o.valor}>
                        {o.label}
                    </option>
                ))}
            </select>
        </label>
    )
}
