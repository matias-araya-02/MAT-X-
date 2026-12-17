import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, CheckCircle2, Landmark, Package, XCircle } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { CopiarLinkButton } from '@/components/pedido/CopiarLinkButton'
import { CopiarTextoButton } from '@/components/pedido/CopiarTextoButton'
import { ProductosColapsables } from '@/components/pedido/ProductosColapsables'

interface Props {
  params: Promise<{ codigo: string }>
}

export const metadata: Metadata = {
  title: 'Resumen del Pedido — MAT-X',
  description: 'Detalle de tu consulta en MAT-X.',
  robots: { index: false },
}

const ESTADO_LABELS: Record<string, { label: string; color: string; paso: number }> = {
  CONSULTA:   { label: 'Consulta enviada',  color: 'bg-primary/10 text-primary', paso: 1 },
  CONFIRMADO: { label: 'Confirmado',        color: 'bg-green-50 text-green-700', paso: 2 },
  PAGADO:     { label: 'Pago recibido',     color: 'bg-green-50 text-green-700', paso: 2 },
  ENVIADO:    { label: 'Listo / En camino', color: 'bg-primary/10 text-primary', paso: 2 },
  ENTREGADO:  { label: 'Entregado',         color: 'bg-green-50 text-green-700', paso: 3 },
  CANCELADO:  { label: 'Cancelado',         color: 'bg-red-50 text-red-600',     paso: 0 },
}

const PASOS = [
  { n: 1, titulo: 'Consulta enviada', detalle: 'Recibimos tu detalle' },
  { n: 2, titulo: 'Coordinamos por WhatsApp', detalle: 'Pago y punto de entrega' },
  { n: 3, titulo: 'Retiro / Entrega', detalle: 'Pedido entregado' },
] as const

// Estados en los que todavía tiene sentido mostrar los datos para transferir
const ESTADOS_PENDIENTES_DE_PAGO = ['CONSULTA', 'CONFIRMADO']

// Hasta esta cantidad de productos, la lista arranca abierta; con más, arranca cerrada
const MAX_ITEMS_ABIERTO = 3
// Miniaturas que se muestran en la cabecera cuando la lista está cerrada
const MAX_MINIATURAS = 3

const money = (n: number) => `$${n.toLocaleString('es-AR')}`

export default async function PedidoPage({ params }: Props) {
  const { codigo } = await params

  const [pedido, config] = await Promise.all([
    prisma.pedido.findUnique({ where: { codigo } }),
    prisma.config.findUnique({ where: { id: 1 } }),
  ])

  if (!pedido) notFound()

  const items = pedido.items as Array<{
    nombre: string
    marca?: string
    imagen?: string
    variante?: string
    precio: number
    cantidad: number
    subtotal?: number
  }>

  const cantidadTotal = items.reduce((acc, i) => acc + i.cantidad, 0)
  const abiertoPorDefecto = items.length <= MAX_ITEMS_ABIERTO
  const miniaturas = items.slice(0, MAX_MINIATURAS).map((i) => i.imagen ?? null)
  const miniaturasExtra = items.length - miniaturas.length

  const estado = ESTADO_LABELS[pedido.estado] ?? {
    label: pedido.estado,
    color: 'bg-primary/10 text-primary',
    paso: 1,
  }
  const cancelado = pedido.estado === 'CANCELADO'

  const waNumber = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '').replace(/\D/g, '')
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '')
  const alias = process.env.NEXT_PUBLIC_ALIAS_TRANSFERENCIA ?? ''
  const titular = process.env.NEXT_PUBLIC_TITULAR_TRANSFERENCIA ?? ''

  const descuentoTransferencia = config?.descuentoTransferencia ?? 0
  const conDescuento = descuentoTransferencia > 0
  const aplicarDescuento = (n: number) =>
    Math.round(n * (1 - descuentoTransferencia / 100))

  const totalTransferencia = conDescuento ? aplicarDescuento(pedido.total) : null
  const ahorro = totalTransferencia !== null ? pedido.total - totalTransferencia : 0

  const mostrarDatosPago =
    totalTransferencia !== null &&
    alias !== '' &&
    ESTADOS_PENDIENTES_DE_PAGO.includes(pedido.estado)

  // Mensaje de WhatsApp con el detalle completo del pedido
  const lineasItems = items.map((item) => {
    const variante = item.variante ? ` (${item.variante})` : ''
    const subtotal = item.subtotal ?? item.precio * item.cantidad
    return `• ${item.nombre}${variante} x${item.cantidad} — ${money(subtotal)}`
  })
  const mensajeWa = [
    `Hola! Te consulto por mi pedido #${pedido.numero} (código: ${pedido.codigo})`,
    '',
    ...lineasItems,
    '',
    `Total efectivo / tarjeta: ${money(pedido.total)}`,
    ...(totalTransferencia !== null
      ? [`Total con transferencia (${descuentoTransferencia}% OFF): ${money(totalTransferencia)}`]
      : []),
    ...(siteUrl ? ['', `${siteUrl}/pedido/${pedido.codigo}`] : []),
  ].join('\n')
  const waHref = waNumber
    ? `https://wa.me/${waNumber}?text=${encodeURIComponent(mensajeWa)}`
    : null

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 sm:py-12">
      {/* Encabezado */}
      <div className="mb-8 text-center">
        <div
          className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center border ${
            cancelado
              ? 'border-red-200 bg-red-50'
              : 'border-primary/25 bg-primary/5 text-primary'
          }`}
        >
          {cancelado ? (
            <XCircle size={28} strokeWidth={1.75} className="text-red-500" />
          ) : (
            <CheckCircle2 size={28} strokeWidth={1.75} />
          )}
        </div>
        <h1 className="font-heading text-2xl font-bold uppercase tracking-wide sm:text-3xl">
          {cancelado ? 'Pedido cancelado' : '¡Consulta enviada!'}
        </h1>
        <p className="mt-2 text-sm text-muted">
          {cancelado
            ? 'Este pedido fue cancelado. Podés escribirnos por WhatsApp ante cualquier duda.'
            : 'Coordinamos el pago y la entrega directamente por WhatsApp.'}
        </p>
      </div>

      {/* Comprobante */}
      <div className="border border-primary/20 bg-white">
        {/* Cabecera */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary/15 p-5 sm:p-6">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-muted">
              Número de pedido
            </p>
            <p className="mt-0.5 font-heading text-2xl font-bold leading-none text-text">
              #{pedido.numero}
            </p>
            <p className="mt-2 font-mono text-xs text-muted">
              {new Date(pedido.createdAt).toLocaleDateString('es-AR', {
                day: '2-digit',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`px-2.5 py-1 font-mono text-xs font-semibold ${estado.color}`}>
              {estado.label}
            </span>
            <CopiarLinkButton />
          </div>
        </div>

        {/* Pasos con barra de progreso segmentada */}
        {!cancelado && (
          <div className="border-b border-primary/15 px-5 py-5 sm:px-6">
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-3">
              {PASOS.map((p) => {
                const completado = estado.paso > p.n || (estado.paso === 3 && p.n === 3)
                const activo = estado.paso === p.n && !completado
                return (
                  <li
                    key={p.n}
                    className={`flex items-start gap-2.5 border-t-2 pt-3 ${
                      completado || activo ? 'border-primary' : 'border-primary/15'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center font-mono text-xs font-bold ${
                        completado
                          ? 'bg-primary text-white'
                          : activo
                            ? 'border border-primary bg-primary/10 text-primary'
                            : 'border border-primary/20 text-muted'
                      }`}
                    >
                      {completado ? <Check size={12} strokeWidth={2.5} /> : p.n}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold leading-tight ${
                          completado || activo ? 'text-text' : 'text-muted'
                        }`}
                      >
                        {p.titulo}
                      </p>
                      <p className="mt-1 text-xs leading-tight text-muted">{p.detalle}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        )}

        {/* Productos: lista desplegable con animación (imagen | datos | precios) */}
        <ProductosColapsables
          cantidadTotal={cantidadTotal}
          miniaturas={miniaturas}
          miniaturasExtra={miniaturasExtra}
          abiertoPorDefecto={abiertoPorDefecto}
        >
          {items.map((item, i) => {
            const subtotal = item.subtotal ?? item.precio * item.cantidad
            const subtotalTransferencia = conDescuento ? aplicarDescuento(subtotal) : null

            return (
              <div
                key={i}
                className="flex gap-3 border-b border-primary/20 py-4 first:pt-0 last:border-b-0 last:pb-0 sm:gap-4"
              >
                {/* Imagen o placeholder */}
                <div className="relative h-20 w-20 shrink-0 self-start border border-primary/15 bg-white sm:h-24 sm:w-24">
                  {item.imagen ? (
                    <Image
                      src={item.imagen}
                      alt={item.nombre}
                      fill
                      sizes="(min-width: 640px) 96px, 80px"
                      className="object-contain p-1.5"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-primary/30">
                      <Package size={28} strokeWidth={1.5} aria-hidden />
                    </div>
                  )}
                </div>

                {/* Datos (izquierda) + bloque de precios (derecha en desktop, debajo en mobile) */}
                <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-semibold leading-tight sm:text-base">
                      {item.marca && (
                        <>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-primary sm:text-xs">
                            {item.marca}
                          </span>
                          <span aria-hidden="true" className="mx-1.5 font-medium text-primary/40">
                            /
                          </span>
                        </>
                      )}
                      {item.nombre}
                    </p>
                    {item.variante && (
                      <p className="mt-0.5 text-[11px] text-muted sm:text-xs">{item.variante}</p>
                    )}
                    <p className="mt-1.5 text-[11px] text-muted sm:text-xs">
                      Cantidad: <span className="font-semibold text-text">{item.cantidad}</span>
                    </p>
                  </div>

                  {/* Bloque a la derecha de la fila, contenido alineado a la izquierda:
                      el precio y la flecha ↳ arrancan en el mismo borde */}
                  <div className="flex shrink-0 flex-col items-start text-left">
                    <span className="text-lg font-semibold leading-none tracking-tight tabular-nums text-text sm:text-xl">
                      {money(subtotal)}
                    </span>
                    {item.cantidad > 1 && (
                      <span className="mt-1 text-[11px] text-muted sm:text-xs">
                        {money(item.precio)} c/u
                      </span>
                    )}
                    {subtotalTransferencia !== null && (
                      <p className="mt-1.5 flex w-fit items-baseline gap-1 bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700 sm:text-xs">
                        <span aria-hidden="true" className="text-primary">↳</span>
                        {money(subtotalTransferencia)} transferencia
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </ProductosColapsables>

        {/* Total (mismo estilo que el footer del carrito). Siempre visible */}
        <div className="border-t border-primary/20 px-5 pb-4 pt-4 font-medium sm:px-6">
          <p className="text-[11px] uppercase tracking-wider text-text">
            {totalTransferencia !== null ? 'Transferencia' : 'Total'}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-[30px] font-bold leading-none tracking-tight tabular-nums text-text">
              {money(totalTransferencia ?? pedido.total)}
            </span>
            {ahorro > 0 && (
              <span className="bg-green-50 px-1.5 py-0.5 text-[11px] leading-snug text-green-700">
                Ahorrás {money(ahorro)}
              </span>
            )}
          </div>

          {totalTransferencia !== null && (
            <div className="mt-3 flex items-center justify-between border-t border-primary/20 pt-2 text-xs">
              <span className="text-muted">Precio con efectivo / tarjeta</span>
              <span className="font-semibold tabular-nums text-text">{money(pedido.total)}</span>
            </div>
          )}

          {!cancelado && (
            <p className="mt-3 text-[11px] text-muted">
              El precio final lo confirma el vendedor por WhatsApp.
            </p>
          )}
        </div>

        {/* Datos para transferir */}
        {mostrarDatosPago && totalTransferencia !== null && (
          <div className="border-t border-primary/15 bg-primary/5 p-5 sm:p-6">
            <h2 className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-primary">
              <Landmark size={14} strokeWidth={2} />
              Datos para transferir
            </h2>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase tracking-wider text-muted">Alias</p>
                <p className="break-all font-mono text-base font-bold text-text">{alias}</p>
                {titular && <p className="mt-0.5 text-xs text-muted">Titular: {titular}</p>}
              </div>
              <CopiarTextoButton texto={alias} label="Copiar alias" labelCopiado="Alias copiado" />
            </div>
            <p className="mt-3 text-xs text-muted">
              Monto a transferir:{' '}
              <strong className="font-mono text-text">{money(totalTransferencia)}</strong>.
              Antes de pagar, confirmá el pedido por WhatsApp y mandá el comprobante ahí.
            </p>
          </div>
        )}

        {/* Notas */}
        {pedido.notas && (
          <div className="border-t border-primary/15 px-5 py-3.5 font-mono text-xs text-muted sm:px-6">
            <span className="font-bold text-text">Notas:</span> {pedido.notas}
          </div>
        )}
      </div>

      {/* Acciones (desktop; en mobile el botón de WhatsApp va fijo abajo) */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary hidden flex-1 items-center justify-center gap-2 text-center sm:flex"
          >
            <WhatsAppIcon size={18} />
            Escribir por WhatsApp
          </a>
        )}
        <Link href="/productos" className="btn-outline flex-1 text-center">
          Seguir comprando
        </Link>
      </div>

      <p className="mt-5 text-center font-mono text-xs text-muted">
        Guardá este link o mencioná el pedido{' '}
        <strong className="text-text">#{pedido.numero}</strong> al momento de retirar o coordinar
        tu entrega.
      </p>

      {/* CTA fijo en mobile */}
      {waHref && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-primary/20 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary flex w-full items-center justify-center gap-2 text-center"
          >
            <WhatsAppIcon size={18} />
            Escribir por WhatsApp
          </a>
        </div>
      )}
    </div>
  )
}