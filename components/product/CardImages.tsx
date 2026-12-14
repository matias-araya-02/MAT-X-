'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'

interface Props {
    imagenes: { url: string; alt: string | null; escala?: number }[]
    nombre: string
    href: string
    /** Badges de descuento / sin stock, que quedan fijos sobre las imágenes */
    children?: React.ReactNode
}

export function CardImages({ imagenes, nombre, href, children }: Props) {
    const pista = useRef<HTMLDivElement>(null)
    const [actual, setActual] = useState(0)
    // Mientras se arrastra (y vuelve a su lugar) se apaga el "snap", para que no pelee con el mouse
    const [libre, setLibre] = useState(false)
    const arrastre = useRef<{ x: number; scroll: number; index: number } | null>(null)
    const seArrastro = useRef(false)
    const espera = useRef<number | undefined>(undefined)
    const finScroll = useRef<number | undefined>(undefined)

    const n = imagenes.length
    const esInfinito = n > 1
    const slides = esInfinito ? [imagenes[n - 1], ...imagenes, imagenes[0]] : imagenes

    // Posicionar en la primera imagen real (índice 1 cuando hay clones)
    useEffect(() => {
        const el = pista.current
        if (!el || !esInfinito) return
        el.scrollLeft = el.clientWidth
    }, [esInfinito, n])

    useEffect(() => () => {
        window.clearTimeout(espera.current)
        window.clearTimeout(finScroll.current)
    }, [])

    function irA(index: number) {
        const el = pista.current
        if (!el) return
        const destino = esInfinito ? index + 1 : index
        el.scrollTo({ left: destino * el.clientWidth, behavior: 'smooth' })
    }

    function reajustarInfinito() {
        const el = pista.current
        if (!el || !esInfinito || arrastre.current) return
        const w = el.clientWidth
        if (w <= 0) return
        const idx = Math.round(el.scrollLeft / w)
        if (idx === 0) {
            el.scrollTo({ left: n * w, behavior: 'auto' })
        } else if (idx === n + 1) {
            el.scrollTo({ left: w, behavior: 'auto' })
        }
    }

    // Arrastre con mouse (en el celular ya se desliza solo)
    function alPresionar(e: React.PointerEvent<HTMLDivElement>) {
        seArrastro.current = false
        if (e.pointerType !== 'mouse' || e.button !== 0 || imagenes.length < 2) return
        e.stopPropagation()
        const el = e.currentTarget
        window.clearTimeout(espera.current)
        arrastre.current = {
            x: e.clientX,
            scroll: el.scrollLeft,
            index: Math.round(el.scrollLeft / el.clientWidth),
        }
    }

    function alMover(e: React.PointerEvent<HTMLDivElement>) {
        const inicio = arrastre.current
        if (!inicio) return
        // Si el botón se soltó fuera de la imagen antes de empezar a arrastrar
        if (e.buttons !== 1) return alSoltar(e)
        const dx = e.clientX - inicio.x
        if (!seArrastro.current) {
            if (Math.abs(dx) < 5) return // todavía puede ser un click
            seArrastro.current = true
            setLibre(true)
            e.currentTarget.setPointerCapture(e.pointerId)
        }
        e.currentTarget.scrollLeft = inicio.scroll - dx
    }

    function alSoltar(e: React.PointerEvent<HTMLDivElement>) {
        const inicio = arrastre.current
        if (!inicio) return
        arrastre.current = null
        if (!seArrastro.current) return
        const el = pista.current
        if (!el) return
        const dx = e.clientX - inicio.x
        // Con 40px de arrastre alcanza para pasar a la siguiente
        const paso = Math.abs(dx) > 40 ? (dx < 0 ? 1 : -1) : 0
        const maxIdx = esInfinito ? n + 1 : n - 1
        const destino = Math.max(0, Math.min(maxIdx, inicio.index + paso))
        el.scrollTo({ left: destino * el.clientWidth, behavior: 'smooth' })
        espera.current = window.setTimeout(() => {
            setLibre(false)
            reajustarInfinito()
        }, 350)
    }

    return (
        <div className="group/imagenes">
            <div className="relative aspect-square bg-white">
                {imagenes.length > 0 ? (
                    <div
                        ref={pista}
                        onScroll={(e) => {
                            const el = e.currentTarget
                            const w = el.clientWidth
                            if (w <= 0) return
                            const idx = Math.round(el.scrollLeft / w)
                            if (esInfinito) {
                                setActual((idx - 1 + n) % n)
                                window.clearTimeout(finScroll.current)
                                finScroll.current = window.setTimeout(reajustarInfinito, 120)
                            } else {
                                setActual(idx)
                            }
                        }}
                        onPointerDown={alPresionar}
                        onPointerMove={alMover}
                        onPointerUp={alSoltar}
                        onPointerCancel={alSoltar}
                        // Evita que el navegador arrastre la imagen o el link como archivo
                        onDragStart={(e) => e.preventDefault()}
                        // Después de arrastrar, el click no tiene que abrir el producto
                        onClickCapture={(e) => {
                            if (!seArrastro.current) return
                            e.preventDefault()
                            e.stopPropagation()
                            seArrastro.current = false
                        }}
                        className={`flex h-full select-none overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${libre ? 'cursor-grabbing [&_a]:cursor-grabbing' : 'snap-x snap-mandatory'
                            }`}
                    >
                        {slides.map((img, i) => (
                            <Link
                                key={
                                    esInfinito && i === 0
                                        ? `clone-prev-${img.url}`
                                        : esInfinito && i === slides.length - 1
                                            ? `clone-next-${img.url}`
                                            : img.url
                                }
                                href={href}
                                tabIndex={-1}
                                className="flex h-full w-full shrink-0 snap-center snap-always items-center justify-center overflow-hidden p-2.5 sm:p-4"
                            >
                                <div
                                    className="relative h-full w-full"
                                    style={{
                                        transform:
                                            (img.escala ?? 100) !== 100
                                                ? `scale(${(img.escala ?? 100) / 100})`
                                                : undefined,
                                    }}
                                >
                                    <Image
                                        src={img.url}
                                        alt={img.alt ?? nombre}
                                        fill
                                        className="object-contain"
                                        sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                                    />
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <Link
                        href={href}
                        tabIndex={-1}
                        className="flex h-full w-full items-center justify-center bg-surface text-xs text-muted sm:text-sm"
                    >
                        Sin imagen
                    </Link>
                )}
                <div className="pointer-events-none absolute inset-0">{children}</div>
            </div>

            {/* El alto se reserva siempre para que las cards queden alineadas */}
            {/* Con mouse, los puntos solo aparecen al pasar por las imágenes. En pantallas táctiles quedan siempre. */}
            <div className="mb-1.5 flex h-4 items-center justify-center gap-1 transition-opacity duration-200 sm:mb-2 sm:h-5 sm:gap-1.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/imagenes:opacity-100 [@media(hover:hover)]:has-[:focus-visible]:opacity-100">
                {imagenes.length > 1 &&
                    imagenes.map((img, i) => (
                        <button
                            key={img.url}
                            type="button"
                            onClick={() => irA(i)}
                            aria-label={`Ver imagen ${i + 1} de ${nombre}`}
                            aria-current={i === actual}
                            className="group/punto flex h-4 items-center sm:h-5"
                        >
                            {/* Mismo estilo que los puntos de InfoBanner, en violeta */}
                            <span
                                className={`block h-1 transition-all duration-300 sm:h-1.5 ${i === actual ? 'w-3 bg-primary sm:w-5' : 'w-1 bg-primary/40 group-hover/punto:bg-primary/70 sm:w-1.5'
                                    }`}
                            />
                        </button>
                    ))}
            </div>
        </div>
    )
}