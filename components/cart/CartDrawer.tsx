'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCartStore } from '@/store/cart'
import { iniciarProgresoNavegacion } from '@/components/layout/NavigationProgress'
import { useBloqueoScroll } from '@/hooks/useBloqueoScroll'
import type { CartItem as CartItemType } from '@/store/cart'
import { CartItem } from './CartItem'
import { X, Loader2, ShoppingCart, Trash2, ArrowLeft } from 'lucide-react'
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
  const [paso, setPaso] = useState<'carrito' | 'datos'>('carrito')
  const [nombreCliente, setNombreCliente] = useState('')
  const [telefono, setTelefono] = useState('')
  const [notas, setNotas] = useState('')
  // Último producto eliminado (para poder deshacerlo) y confirmación de "Vaciar carrito"
  const [eliminado, setEliminado] = useState<{ item: CartItemType; index: number } | null>(null)
  const [confirmandoVaciar, setConfirmandoVaciar] = useState(false)

  const asideRef = useRef<HTMLElement>(null)
  const cerrarRef = useRef<HTMLButtonElement>(null)
  const nombreRef = useRef<HTMLInputElement>(null)

  useEffect(() => setMounted(true), [])

  useBloqueoScroll(isOpen)

  // Abierto: foco dentro del carrito, Escape cierra y Tab queda atrapado
  useEffect(() => {
    if (!isOpen) return
    const previo = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => cerrarRef.current?.focus(), 50)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCart()
        return
      }
      if (e.key !== 'Tab' || !asideRef.current) return
      const f = asideRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled])',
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
      previo?.focus()
    }
  }, [isOpen, closeCart])

  // Al cerrar el carrito se descartan el aviso de "Deshacer" y la confirmación pendiente
  useEffect(() => {
    if (!isOpen) {
      setEliminado(null)
      setConfirmandoVaciar(false)
      setPaso('carrito')
      setError(null)
    }
  }, [isOpen])

  // Foco en el campo nombre al avanzar al paso de datos
  useEffect(() => {
    if (paso === 'datos' && isOpen) {
      const t = window.setTimeout(() => nombreRef.current?.focus(), 60)
      return () => window.clearTimeout(t)
    }
  }, [paso, isOpen])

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

  function irADatos() {
    if (items.length === 0) return
    setConfirmandoVaciar(false)
    setError(null)
    setPaso('datos')
  }

  async function handleCheckout(e?: React.FormEvent) {
    e?.preventDefault()
    if (items.length === 0) return

    const nombreLimpio = nombreCliente.trim()
    const telefonoLimpio = telefono.trim()
    const notasLimpia = notas.trim()

    if (nombreLimpio.length < 2) {
      setError('Ingresá tu nombre.')
      nombreRef.current?.focus()
      return
    }
    if (telefonoLimpio.replace(/\D/g, '').length < 8) {
      setError('Ingresá un número de WhatsApp válido.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const payload = {
        items: items.map((i) => ({
          productoId: i.productoId,
          varianteId: i.varianteId,
          cantidad: i.cantidad,
        })),
        nombreCliente: nombreLimpio,
        telefono: telefonoLimpio,
        ...(notasLimpia ? { notas: notasLimpia } : {}),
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
      setNombreCliente('')
      setTelefono('')
      setNotas('')
      setPaso('carrito')
      closeCart()
      const urlDestino = `/pedido/${data.pedidoCodigo}`
      iniciarProgresoNavegacion(urlDestino)
      router.push(urlDestino)
    } catch {
      setError('Error de conexión. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* Fondo: mismo color, blur y fundido que la búsqueda y el menú */}
      <div
        data-lenis-prevent
        aria-hidden
        onClick={closeCart}
        className={`fixed inset-0 z-40 bg-zinc-950/40 backdrop-blur-[2px] transition-[opacity,visibility] duration-300 motion-reduce:transition-none ${isOpen ? 'visible opacity-100' : 'invisible opacity-0'
          }`}
      />

      {/* Drawer: 90% del ancho en celular (queda una franja de fondo para tocar y cerrar) */}
      {/* Pesos: bold (título, total, botón principal), semibold (nombres, subtotales), medium (resto) */}
      <aside
        ref={asideRef}
        data-lenis-prevent
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de compras"
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 h-full w-[90%] max-w-md md:max-w-[420px] bg-background font-medium z-50 shadow-2xl transition-[transform,visibility] duration-300 flex flex-col ${isOpen ? 'translate-x-0 visible' : 'translate-x-full invisible'
          }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-primary/20">
          <div className="flex min-w-0 items-center gap-3">
            <h2 className="flex items-center gap-3 text-xl font-bold uppercase leading-none tracking-wide text-text">
              <span aria-hidden className="h-px w-6 bg-primary" />
              {paso === 'datos' ? 'Tus datos' : 'Tu carrito'}
            </h2>
            {paso === 'carrito' && cantidadTotal > 0 && (
              <span className="bg-primary/10 px-2 py-1 text-xs leading-none text-primary">
                {cantidadTotal} {cantidadTotal === 1 ? 'producto' : 'productos'}
              </span>
            )}
          </div>
          <button
            ref={cerrarRef}
            onClick={closeCart}
            className="-mr-2.5 p-2.5 text-muted hover:text-text transition-colors"
            aria-label="Cerrar carrito"
          >
            <X size={20} strokeWidth={2} />
          </button>
        </div>

        {paso === 'datos' && items.length > 0 ? (
          <form onSubmit={handleCheckout} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <button
                type="button"
                onClick={() => {
                  setPaso('carrito')
                  setError(null)
                }}
                disabled={loading}
                className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted hover:text-primary transition-colors disabled:opacity-50"
              >
                <ArrowLeft size={14} strokeWidth={2} />
                Volver al carrito
              </button>

              <p className="text-sm text-muted leading-relaxed">
                Dejanos tu nombre y WhatsApp para confirmar stock y coordinar el pago o entrega.
              </p>

              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="checkout-nombre"
                    className="mb-1 block font-mono text-xs uppercase tracking-wider text-muted"
                  >
                    Nombre *
                  </label>
                  <input
                    ref={nombreRef}
                    id="checkout-nombre"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    disabled={loading}
                    value={nombreCliente}
                    onChange={(e) => setNombreCliente(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full border border-primary/30 bg-background px-3 py-2.5 text-sm text-text focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-telefono"
                    className="mb-1 block font-mono text-xs uppercase tracking-wider text-muted"
                  >
                    WhatsApp *
                  </label>
                  <input
                    id="checkout-telefono"
                    type="tel"
                    inputMode="tel"
                    required
                    maxLength={25}
                    autoComplete="tel"
                    disabled={loading}
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="Ej: 261 555-1234"
                    className="w-full border border-primary/30 bg-background px-3 py-2.5 text-sm text-text focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-notas"
                    className="mb-1 block font-mono text-xs uppercase tracking-wider text-muted"
                  >
                    Nota (opcional)
                  </label>
                  <textarea
                    id="checkout-notas"
                    rows={2}
                    maxLength={500}
                    disabled={loading}
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                    placeholder="Ej: Retiro por Mendoza, horario preferido..."
                    className="w-full resize-none border border-primary/30 bg-background px-3 py-2.5 text-sm text-text focus:border-primary focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-primary/20 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <p className="text-[11px] uppercase tracking-wider text-text">
                {totalTransferencia !== null ? 'Transferencia' : 'Total'}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="text-[30px] font-bold leading-none tracking-tight tabular-nums text-text">
                  ${totalMostrado.toLocaleString('es-AR')}
                </span>
                {ahorro > 0 && (
                  <span className="bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700">
                    Ahorrás ${ahorro.toLocaleString('es-AR')}
                  </span>
                )}
              </div>

              {totalTransferencia !== null && (
                <div className="mt-3 flex items-center justify-between border-t border-primary/20 pt-2 text-xs">
                  <span className="text-muted">Precio con efectivo</span>
                  <span className="font-semibold tabular-nums text-text">
                    ${totalTarjeta.toLocaleString('es-AR')}
                  </span>
                </div>
              )}

              {error && (
                <p className="mt-2 rounded bg-red-50 p-2 text-xs text-red-500">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary mt-3 flex w-full items-center justify-center gap-2 whitespace-nowrap !px-3 !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} strokeWidth={2} className="animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <WhatsAppIcon size={16} />
                    Enviar consulta
                  </>
                )}
              </button>

              <p className="mt-2 text-center text-[11px] text-muted">
                No te vamos a sacar de la página; te escribimos por WhatsApp.
              </p>
            </div>
          </form>
        ) : (
          <>
            {/* Items (con un fade al final que indica que la lista sigue por detrás del resumen) */}
            <div className="relative min-h-0 flex-1">
              <div className="h-full overflow-y-auto p-4 space-y-4">
                {items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <ShoppingCart size={48} strokeWidth={1.5} className="text-muted mb-4" />
                    <p className="text-muted">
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
                className="mx-4 mb-3 flex items-center justify-between gap-3 border border-primary/40 bg-white px-3 py-2.5 text-xs text-primary"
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
              <div className="border-t border-primary/20 bg-white px-4 pt-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                {/* Total */}
                <p className="text-[11px] uppercase tracking-wider text-text">
                  {totalTransferencia !== null ? 'Transferencia' : 'Total'}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-[30px] font-bold leading-none tracking-tight tabular-nums text-text">
                    ${totalMostrado.toLocaleString('es-AR')}
                  </span>
                  {ahorro > 0 && (
                    <span className="bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700">
                      Ahorrás ${ahorro.toLocaleString('es-AR')}
                    </span>
                  )}
                </div>

                {totalTransferencia !== null && (
                  <div className="mt-3 flex items-center justify-between border-t border-primary/20 pt-2 text-xs">
                    <span className="text-muted">Precio con efectivo</span>
                    <span className="font-semibold tabular-nums text-text">
                      ${totalTarjeta.toLocaleString('es-AR')}
                    </span>
                  </div>
                )}

                {error && (
                  <p className="mt-2 rounded bg-red-50 p-2 text-xs text-red-500">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  onClick={irADatos}
                  disabled={loading}
                  className="btn-primary mt-3 flex w-full items-center justify-center gap-2 whitespace-nowrap !px-3 !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <WhatsAppIcon size={16} />
                  Consultar por WhatsApp
                </button>

                {/* Vaciar carrito: pide confirmación antes de borrar todo */}
                {confirmandoVaciar ? (
                  <div className="mt-1 flex items-center justify-between gap-2 py-1">
                    <span className="text-xs text-text">¿Vaciar el carrito?</span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setConfirmandoVaciar(false)}
                        className="h-9 border border-primary/40 px-3 text-xs text-text transition-colors hover:border-primary"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={() => {
                          clearCart()
                          setConfirmandoVaciar(false)
                        }}
                        className="h-9 bg-red-500 px-3 text-xs font-bold text-white transition-colors hover:bg-red-600"
                      >
                        Sí, vaciar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmandoVaciar(true)}
                    disabled={loading}
                    className="mt-1 flex w-full items-center justify-center gap-2 py-1.5 text-xs text-muted transition-colors hover:text-red-500 disabled:opacity-40"
                  >
                    <Trash2 size={14} strokeWidth={2} />
                    Vaciar carrito
                  </button>
                )}

                <p className="text-center text-[11px] text-muted">
                  El precio final lo confirma el vendedor por WhatsApp.
                </p>
              </div>
            )}
          </>
        )}
      </aside>
    </>
  )
}