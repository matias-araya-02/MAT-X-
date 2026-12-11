'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/store/cart'
import { CartItem } from './CartItem'
import { X, Loader2, Trash2 } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

interface Props {
  /** % de descuento por pagar en efectivo o transferencia (el mismo que recibe ProductCard). 0 = no se muestra */
  descuentoTransferencia?: number
}

export function CartDrawer({ descuentoTransferencia = 0 }: Props) {
  const router = useRouter()
  const { items, isOpen, closeCart, clearCart, totalPrice } = useCartStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return null

  // Precio normal (pagando con tarjeta) y precio con efectivo o transferencia
  const totalTarjeta = totalPrice()
  const totalTransferencia =
    descuentoTransferencia > 0
      ? Math.round(totalTarjeta * (1 - descuentoTransferencia / 100))
      : null
  const ahorro = totalTransferencia !== null ? totalTarjeta - totalTransferencia : 0
  const totalMostrado = totalTransferencia ?? totalTarjeta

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
        data-lenis-prevent
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 h-full w-[90%] max-w-md bg-background z-50 shadow-2xl transition-[transform,visibility] duration-300 flex flex-col ${isOpen ? 'translate-x-0 visible' : 'translate-x-full invisible'
          }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-primary/20">
          <h2 className="font-heading text-xl font-bold uppercase tracking-wider">
            Tu Carrito
          </h2>
          <button
            onClick={closeCart}
            className="-mr-2.5 p-2.5 text-muted hover:text-text transition-colors"
            aria-label="Cerrar carrito"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <ShoppingCartEmpty className="w-16 h-16 text-muted/30 mb-4" />
              <p className="font-mono text-muted">
                El carrito está vacío.
              </p>
            </div>
          ) : (
            items.map((item) => (
              <CartItem
                key={`${item.productoId}-${item.varianteId}`}
                item={item}
                descuentoTransferencia={descuentoTransferencia}
              />
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-primary/20 px-4 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            {/* Total */}
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
              {totalTransferencia !== null ? 'Efectivo o transferencia' : 'Total'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
              <span
                className={`font-sans text-[30px] font-bold leading-none tracking-tight tabular-nums ${totalTransferencia !== null ? 'text-green-700' : 'text-text'
                  }`}
              >
                ${totalMostrado.toLocaleString('es-AR')}
              </span>
              {ahorro > 0 && (
                <span className="bg-green-50 px-2 py-1 font-mono text-[10px] font-bold text-green-700">
                  Ahorrás ${ahorro.toLocaleString('es-AR')}
                </span>
              )}
            </div>

            {totalTransferencia !== null && (
              <div className="mt-3 flex items-center justify-between border-t border-primary/10 pt-2 font-mono text-[11px]">
                <span className="text-muted">Con tarjeta</span>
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

            <button
              onClick={clearCart}
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 py-1.5 font-mono text-xs text-muted transition-colors hover:text-red-500 disabled:opacity-40"
            >
              <Trash2 size={13} strokeWidth={2} />
              Vaciar carrito
            </button>

            <p className="text-center font-mono text-[10px] text-muted">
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
