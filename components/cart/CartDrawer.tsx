'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/store/cart'
import type { CartItem as CartItemType } from '@/store/cart'
import { CartItem } from './CartItem'
import { X, Loader2, Trash2 } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

interface Props {
  /** % de descuento por pagar en efectivo o transferencia (el mismo que recibe ProductCard). 0 = no se muestra */
  descuentoTransferencia?: number
}

// Tiempo que queda disponible el "Deshacer" y la confirmación de vaciar
const DESHACER_MS = 5000
const CONFIRMAR_VACIAR_MS = 5000

export function CartDrawer({ descuentoTransferencia = 0 }: Props) {
  const router = useRouter()
  const { items, isOpen, closeCart, clearCart, removeItem, totalPrice } = useCartStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  // Último producto eliminado (para poder deshacerlo) y confirmación de "Vaciar carrito"
  const [eliminado, setEliminado] = useState<{ item: CartItemType; index: number } | null>(null)
  const [confirmandoVaciar, setConfirmandoVaciar] = useState(false)

  const asideRef = useRef<HTMLElement>(null)
  const cerrarRef = useRef<HTMLButtonElement>(null)

  useEffect(() => setMounted(true), [])

  // Abierto: sin scroll de fondo, foco dentro del carrito, Escape cierra y Tab queda atrapado
  useEffect(() => {
    if (!isOpen) return
    const previo = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => cerrarRef.current?.focus(), 50)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCart()
        return
      }
      if (e.key !== 'Tab' || !asideRef.current) return
      const f = asideRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      )
      if (f.length === 0) return
      const primero = f[0]
      const ultimo = f[f.length - 1]
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
      previo?.focus()
    }
  }, [isOpen, closeCart])

  // Al cerrar el carrito se descartan el aviso de "Deshacer" y la confirmación pendiente
  useEffect(() => {
    if (!isOpen) {
      setEliminado(null)
      setConfirmandoVaciar(false)
    }
  }, [isOpen])

  // El aviso de "Deshacer" desaparece solo
  useEffect(() => {
    if (!eliminado) return
    const t = window.setTimeout(() => setEliminado(null), DESHACER_MS)
    return () => window.clearTimeout(t)
  }, [eliminado])

  // La confirmación de "Vaciar carrito" se cancela sola
  useEffect(() => {
    if (!confirmandoVaciar) return
    const t = window.setTimeout(() => setConfirmandoVaciar(false), CONFIRMAR_VACIAR_MS)
    return () => window.clearTimeout(t)
  }, [confirmandoVaciar])

  if (!mounted) return null

  // Precio normal (pagando con tarjeta) y precio con efectivo o transferencia
  const totalTarjeta = totalPrice()
  const totalTransferencia =
    descuentoTransferencia > 0
      ? Math.round(totalTarjeta * (1 - descuentoTransferencia / 100))
      : null
  const ahorro = totalTransferencia !== null ? totalTarjeta - totalTransferencia : 0
  const totalMostrado = totalTransferencia ?? totalTarjeta
  const cantidadTotal = items.reduce((acc, i) => acc + i.cantidad, 0)

  function eliminar(item: CartItemType) {
    const index = items.findIndex(
      (i) => i.productoId === item.productoId && i.varianteId === item.varianteId,
    )
    removeItem(item.productoId, item.varianteId)
    setEliminado({ item, index })
  }

  function deshacer() {
    if (!eliminado) return
    const { item, index } = eliminado
    // Se vuelve a insertar en su lugar original (si ya está, no se duplica)
    useCartStore.setState((s) => {
      const yaEsta = s.items.some(
        (i) => i.productoId === item.productoId && i.varianteId === item.varianteId,
      )
      if (yaEsta) return s
      const siguiente = [...s.items]
      siguiente.splice(Math.min(index, siguiente.length), 0, item)
      return { items: siguiente }
    })
    setEliminado(null)
  }

  async function handleCheckout() {
    if (items.length === 0) return
    setLoading(true)
    setError(null)

    try {
      const payload = {
        items: items.map((i) => ({
          productoId: i.productoId,
          varianteId: i.varianteId,
          cantidad: i.cantidad,
        })),
      }

      const res = await fetch('/api/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Error al crear el pedido')
        return
      }

      clearCart()
      closeCart()
      window.open(data.whatsappUrl, '_blank')
      router.push(`/pedido/${data.pedidoCodigo}`)
    } catch {
      setError('Error de conexión. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          data-lenis-prevent
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          onClick={closeCart}
        />
      )}

      {/* Drawer: 90% del ancho en celular (queda una franja de fondo para tocar y cerrar) */}
      <aside
        ref={asideRef}
        data-lenis-prevent
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 h-full w-[90%] max-w-md bg-background z-50 shadow-2xl transition-[transform,visibility] duration-300 flex flex-col ${
          isOpen ? 'translate-x-0 visible' : 'translate-x-full invisible'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-primary/20">
          {cantidadTotal > 0 ? (
            <div className="min-w-0">
              <p className="flex items-center gap-3 font-mono text-[11px] font-medium uppercase tracking-[0.25em] text-primary">
                <span aria-hidden className="h-px w-8 bg-primary" />
                Tu carrito
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold uppercase leading-none tracking-wider">
                {cantidadTotal} {cantidadTotal === 1 ? 'producto' : 'productos'}
              </h2>
            </div>
          ) : (
            <h2 className="font-heading text-xl font-bold uppercase tracking-wider">
              Tu Carrito
            </h2>
          )}
          <button
            ref={cerrarRef}
            onClick={closeCart}
            className="-mr-2.5 p-2.5 text-muted hover:text-text transition-colors"
            aria-label="Cerrar carrito"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Items (con un fade al final que indica que la lista sigue por detrás del resumen) */}
        <div className="relative min-h-0 flex-1">
        <div className="h-full overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <ShoppingCartEmpty className="w-16 h-16 text-muted/30 mb-4" />
              <p className="font-mono text-muted">
                El carrito está vacío.
              </p>
              <Link
                href="/productos"
                onClick={closeCart}
                className="btn-primary mt-6 inline-flex items-center justify-center !px-6 text-sm"
              >
                Ver productos
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <CartItem
                key={`${item.productoId}-${item.varianteId}`}
                item={item}
                descuentoTransferencia={descuentoTransferencia}
                onRemove={eliminar}
              />
            ))
          )}
        </div>
        {items.length > 0 && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-background to-transparent"
          />
        )}
        </div>

        {/* Aviso de producto eliminado */}
        {eliminado && (
          <div
            role="status"
            className="mx-4 mb-3 flex items-center justify-between gap-3 bg-zinc-900 px-3 py-2.5 font-mono text-xs text-white"
          >
            <span className="min-w-0 truncate">{eliminado.item.nombre} eliminado</span>
            <button
              onClick={deshacer}
              className="shrink-0 font-bold uppercase tracking-wider underline underline-offset-2"
            >
              Deshacer
            </button>
          </div>
        )}

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-primary/25 bg-[linear-gradient(180deg,#F3EFFF_0%,#E9E1FE_100%)] px-4 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_18px_-14px_rgba(124,58,237,0.35)]">
            {/* Total */}
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#4C1D95]/80">
              {totalTransferencia !== null ? 'Transferencia' : 'Total'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span className="font-sans text-[30px] font-bold leading-none tracking-tight tabular-nums text-text">
                ${totalMostrado.toLocaleString('es-AR')}
              </span>
              {ahorro > 0 && (
                <span className="bg-green-50 px-1.5 py-0.5 font-mono text-[11px] leading-snug text-green-700">
                  Ahorrás ${ahorro.toLocaleString('es-AR')}
                </span>
              )}
            </div>

            {totalTransferencia !== null && (
              <div className="mt-3 flex items-center justify-between border-t border-primary/20 pt-2 font-mono text-[11px]">
                <span className="text-[#4C1D95]/80">Precio con efectivo</span>
                <span className="font-bold text-text">
                  ${totalTarjeta.toLocaleString('es-AR')}
                </span>
              </div>
            )}

            {error && (
              <p className="mt-2 rounded bg-red-50 p-2 font-mono text-xs text-red-500">
                {error}
              </p>
            )}

            <button
              onClick={handleCheckout}
              disabled={loading}
              className="btn-primary mt-3 flex w-full items-center justify-center gap-2 whitespace-nowrap !px-3 !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Procesando...
                </>
              ) : (
                <>
                  <WhatsAppIcon size={16} />
                  Consultar por WhatsApp
                </>
              )}
            </button>

            {/* Vaciar carrito: pide confirmación antes de borrar todo */}
            {confirmandoVaciar ? (
              <div className="mt-1 flex items-center justify-between gap-2 py-1">
                <span className="font-mono text-xs text-text">¿Vaciar el carrito?</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setConfirmandoVaciar(false)}
                    className="h-9 border border-primary/40 bg-white/60 px-3 font-mono text-xs text-text transition-colors hover:border-primary"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={() => {
                      clearCart()
                      setConfirmandoVaciar(false)
                    }}
                    className="h-9 bg-red-500 px-3 font-mono text-xs font-bold text-white transition-colors hover:bg-red-600"
                  >
                    Sí, vaciar
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setConfirmandoVaciar(true)}
                disabled={loading}
                className="mt-1 flex w-full items-center justify-center gap-2 py-1.5 font-mono text-xs text-[#4C1D95]/80 transition-colors hover:text-red-500 disabled:opacity-40"
              >
                <Trash2 size={13} strokeWidth={2} />
                Vaciar carrito
              </button>
            )}

            <p className="text-center font-mono text-[10px] text-[#4C1D95]/80">
              El precio final lo confirma el vendedor por WhatsApp.
            </p>
          </div>
        )}
      </aside>
    </>
  )
}

// Mini componente para el carrito vacío
function ShoppingCartEmpty({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </svg>
  )
}