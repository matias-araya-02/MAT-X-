'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { ArrowUpRight, Send, X } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { useCartStore } from '@/store/cart'

const OPCIONES_RAPIDAS = [
  {
    id: 'asesoramiento',
    etiqueta: 'Asesoramiento en periféricos',
    mensaje: 'Hola MAT-X! Necesito asesoramiento para elegir un periférico.',
  },
  {
    id: 'envios-pagos',
    etiqueta: 'Envíos y 10% OFF transferencia',
    mensaje:
      'Hola MAT-X! Quería consultar por envíos y pago con transferencia.',
  },
  {
    id: 'cables-pedidos',
    etiqueta: 'Cables coiled / estado de pedido',
    mensaje:
      'Hola MAT-X! Quería consultar por cables coiled o el estado de un pedido.',
  },
] as const

const UMBRAL_SCROLL_PX = 180

function construirUrlWhatsApp(mensaje: string) {
  const numero = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '')
  const texto = encodeURIComponent(mensaje)
  return numero ? `https://wa.me/${numero}?text=${texto}` : `https://wa.me/?text=${texto}`
}

export function WhatsAppFloat() {
  const pathname = usePathname()
  const isCartOpen = useCartStore((s) => s.isOpen)

  const [mounted, setMounted] = useState(false)
  const [loaderActivo, setLoaderActivo] = useState(false)
  const [scrolleado, setScrolleado] = useState(false)
  const [footerVisible, setFooterVisible] = useState(false)
  const [abierto, setAbierto] = useState(false)
  const [mensajeCustom, setMensajeCustom] = useState('')
  const [productoActual, setProductoActual] = useState<string | null>(null)

  const contenedorRef = useRef<HTMLDivElement>(null)
  const botonRef = useRef<HTMLButtonElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Esperar a que desaparezca LogoLoader si está activo en la primera visita
  useEffect(() => {
    if (!mounted) return

    const checkLoader = () => {
      const el = document.getElementById('matx-loader')
      const visible = Boolean(el && getComputedStyle(el).display !== 'none')
      setLoaderActivo(visible)
      return visible
    }

    if (!checkLoader()) return

    const observer = new MutationObserver(() => {
      if (!checkLoader()) observer.disconnect()
    })
    observer.observe(document.body, { childList: true, subtree: true, attributes: true })

    return () => observer.disconnect()
  }, [mounted])

  // Detectar scroll para aparecer después del hero (en fichas de producto se muestra igual tras un instante)
  useEffect(() => {
    if (!mounted) return

    const enDetalleProducto =
      pathname.startsWith('/productos/') && pathname !== '/productos'

    const onScroll = () => {
      setScrolleado(enDetalleProducto || window.scrollY > UMBRAL_SCROLL_PX)
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [mounted, pathname])

  // Ocultar suavemente cuando el Footer entra en pantalla (evita duplicar el CTA de WhatsApp)
  useEffect(() => {
    if (!mounted) return
    const footer = document.querySelector('footer')
    if (!footer) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setFooterVisible(entry.isIntersecting)
      },
      { threshold: 0.08 }
    )
    observer.observe(footer)

    return () => observer.disconnect()
  }, [mounted, pathname])

  // Capturar el nombre del producto actual si el usuario está en /productos/[slug]
  useEffect(() => {
    if (!mounted) return
    const enDetalleProducto =
      pathname.startsWith('/productos/') && pathname !== '/productos'

    if (!enDetalleProducto) {
      setProductoActual(null)
      return
    }

    const titulo = document.querySelector('main h1')?.textContent?.trim()
    setProductoActual(titulo || null)
  }, [mounted, pathname, abierto])

  // Cerrar el popover al cambiar de ruta, abrir el carrito o entrar al footer
  useEffect(() => {
    setAbierto(false)
  }, [pathname])

  useEffect(() => {
    if (isCartOpen || footerVisible) {
      setAbierto(false)
    }
  }, [isCartOpen, footerVisible])

  // Cerrar con Escape o click afuera
  useEffect(() => {
    if (!abierto) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbierto(false)
        botonRef.current?.focus()
      }
    }

    const onPointerDown = (e: PointerEvent) => {
      if (
        contenedorRef.current &&
        !contenedorRef.current.contains(e.target as Node)
      ) {
        setAbierto(false)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [abierto])

  // Enfocar input en desktop al abrir el panel
  useEffect(() => {
    if (!abierto) return
    if (window.matchMedia('(min-width: 768px)').matches) {
      const id = setTimeout(() => inputRef.current?.focus(), 60)
      return () => clearTimeout(id)
    }
  }, [abierto])

  if (!mounted) return null

  const visible = !loaderActivo && scrolleado && !footerVisible && !isCartOpen

  function abrirWhatsApp(mensaje: string) {
    window.open(construirUrlWhatsApp(mensaje), '_blank', 'noopener,noreferrer')
    setAbierto(false)
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const limpio = mensajeCustom.trim()
    const texto =
      limpio ||
      (productoActual
        ? `Hola MAT-X! Estoy viendo "${productoActual}" y quería hacerles una consulta.`
        : 'Hola MAT-X! Quería hacer una consulta.')
    setMensajeCustom('')
    abrirWhatsApp(texto)
  }

  return (
    <div
      ref={contenedorRef}
      aria-hidden={!visible}
      className={`fixed bottom-4 right-4 z-30 flex flex-col items-end gap-3 transition-all duration-300 ease-out md:bottom-5 md:right-5 motion-reduce:transition-none ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-4 opacity-0 pointer-events-none'
      }`}
    >
      {/* Mini Popover Neo-Brutalista */}
      {abierto && (
        <div
          id="whatsapp-float-panel"
          role="dialog"
          aria-label="Consultas por WhatsApp"
          data-lenis-prevent
          className="w-[calc(100vw-2rem)] max-w-[330px] border border-primary bg-background text-text shadow-[6px_6px_0_0_#7C3AED]"
        >
          {/* Cabecera */}
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <WhatsAppIcon size={16} />
              <span className="font-heading text-xs font-bold uppercase tracking-widest">
                MAT-X // Soporte
              </span>
              <span className="inline-flex items-center gap-1 bg-lime px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#09090B]">
                <span className="h-1.5 w-1.5 bg-[#09090B]" aria-hidden="true" />
                Online
              </span>
            </div>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Cerrar panel de WhatsApp"
              className="p-0.5 text-white/80 transition-colors hover:text-white"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
          </div>

          {/* Sub-barra */}
          <div className="border-b border-dashed border-primary/30 bg-surface px-4 py-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Respuesta directa · Mendoza y envíos
            </p>
          </div>

          {/* Accesos rápidos */}
          <div className="space-y-2 p-3">
            {productoActual && (
              <button
                type="button"
                onClick={() =>
                  abrirWhatsApp(
                    `Hola MAT-X! Estoy viendo "${productoActual}" y quería hacerles una consulta.`
                  )
                }
                className="group flex w-full items-center justify-between gap-2 border border-primary bg-accent/40 px-3 py-2 text-left transition-colors hover:bg-primary hover:text-white"
              >
                <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold uppercase tracking-widest text-primary group-hover:text-lime">
                    Producto actual
                  </span>
                  <span className="block truncate font-heading text-xs font-bold uppercase tracking-wider">
                    {productoActual}
                  </span>
                </div>
                <ArrowUpRight
                  size={15}
                  className="flex-shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>
            )}

            <div className="space-y-1.5">
              {OPCIONES_RAPIDAS.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => abrirWhatsApp(op.mensaje)}
                  className="group flex w-full items-center justify-between gap-2 border border-primary/20 bg-surface px-3 py-2 text-left font-mono text-xs text-text transition-colors hover:border-primary hover:bg-accent/30"
                >
                  <span>{op.etiqueta}</span>
                  <ArrowUpRight
                    size={14}
                    className="flex-shrink-0 text-primary transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Input directo */}
          <form
            onSubmit={handleSubmit}
            className="flex items-stretch border-t border-dashed border-primary/30 bg-surface p-3 gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={mensajeCustom}
              onChange={(e) => setMensajeCustom(e.target.value)}
              placeholder="Escribí tu consulta..."
              aria-label="Escribí tu consulta para WhatsApp"
              maxLength={240}
              className="min-w-0 flex-1 border border-primary/30 bg-white px-2.5 py-2 font-mono text-xs text-text placeholder:text-muted focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Enviar consulta por WhatsApp"
              className="flex items-center justify-center bg-primary px-3 text-white transition-colors hover:bg-primary/90"
            >
              <Send size={14} strokeWidth={2.2} />
            </button>
          </form>
        </div>
      )}

      {/* Botón flotante + etiqueta lateral en desktop */}
      <div className="group/wa relative flex items-center">
        {!abierto && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-full mr-3 hidden h-12 translate-x-2 items-center whitespace-nowrap border border-primary bg-white px-3 font-mono text-[11px] font-bold uppercase tracking-widest text-primary opacity-0 shadow-[4px_4px_0_0_#7C3AED] transition-all duration-150 group-hover/wa:translate-x-0 group-hover/wa:opacity-100 md:flex"
          >
            Consultas // WA
          </span>
        )}

        <div className="relative">
          {/* Micro-indicador lime */}
          {!abierto && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-1 z-10 flex h-3 w-3 -translate-x-[5px] -translate-y-[5px] transition-transform duration-150 group-hover/wa:translate-x-0 group-hover/wa:translate-y-0"
            >
              <span className="absolute inline-flex h-full w-full bg-lime opacity-75 motion-safe:animate-ping" />
              <span className="relative inline-flex h-3 w-3 border border-[#09090B] bg-lime" />
            </span>
          )}

          <button
            ref={botonRef}
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-controls="whatsapp-float-panel"
            aria-label={
              abierto ? 'Cerrar consultas de WhatsApp' : 'Abrir consultas por WhatsApp'
            }
            tabIndex={visible ? 0 : -1}
            className="btn-neo h-12 w-12 p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
          >
            {abierto ? (
              <X size={20} strokeWidth={2.5} />
            ) : (
              <WhatsAppIcon size={22} />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
