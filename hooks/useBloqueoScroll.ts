import { useEffect } from 'react'

// Cuántos paneles abiertos están pidiendo el bloqueo (así uno no desbloquea al otro)
let abiertos = 0

/** Bloquea el scroll de la página mientras `activo` sea true */
export function useBloqueoScroll(activo: boolean) {
    useEffect(() => {
        if (!activo) return

        if (abiertos++ === 0) {
            document.documentElement.style.overflow = 'hidden'
            document.body.style.overflow = 'hidden'
            // Sin esto el scroll suave (Lenis) sigue moviendo la página aunque esté overflow hidden
            document.body.setAttribute('data-lenis-prevent', '')
        }

        return () => {
            if (--abiertos === 0) {
                document.documentElement.style.overflow = ''
                document.body.style.overflow = ''
                document.body.removeAttribute('data-lenis-prevent')
            }
        }
    }, [activo])
}