import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, CheckCircle2, Landmark, XCircle } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'
import { CopiarLinkButton } from '@/components/pedido/CopiarLinkButton'
import { CopiarTextoButton } from '@/components/pedido/CopiarTextoButton'

interface Props {
  params: Promise<{ codigo: string }>
}

export const metadata: Metadata = {
  title: 'Resumen del Pedido — MAT-X',
  description: 'Detalle de tu consulta en MAT-X.',
  robots: { index: false },
}

const ESTADO_LABELS: Record<string, { label: string; color: string; paso: number }> = {
  CONSULTA: { label: 'Consulta enviada', color: 'bg-primary/10 text-primary', paso: 1 },
  CONFIRMADO: { label: 'Confirmado', color: 'bg-green-50 text-green-700', paso: 2 },
  PAGADO: { label: 'Pago recibido', color: 'bg-green-50 text-green-700', paso: 2 },
  ENVIADO: { label: 'Listo / En camino', color: 'bg-primary/10 text-primary', paso: 2 },
  ENTREGADO: { label: 'Entregado', color: 'bg-green-50 text-green-700', paso: 3 },
  CANCELADO: { label: 'Cancelado', color: 'bg-red-50 text-red-600', paso: 0 },
}

const PASOS = [
  { n: 1, titulo: 'Consulta enviada', detalle: 'Recibimos tu detalle' },
  { n: 2, titulo: 'Coordinamos por WhatsApp', detalle: 'Pago y punto de entrega' },
  { n: 3, titulo: 'Retiro / Entrega', detalle: 'Pedido entregado' },
] as const

// Estados en los que todavía tiene sentido mostrar los datos para transferir
const ESTADOS_PENDIENTES_DE_PAGO = ['CONSULTA', 'CONFIRMADO']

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
    variante?: string
    precio: number
    cantidad: number
    subtotal?: number
  }>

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
  const totalTransferencia =
    descuentoTransferencia > 0
      ? Math.round(pedido.total * (1 - descuentoTransferencia / 100))
      : null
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
          className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center border ${cancelado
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
                    className={`flex items-start gap-2.5 border-t-2 pt-3 ${completado || activo ? 'border-primary' : 'border-primary/15'
                      }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center font-mono text-xs font-bold ${completado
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
                        className={`text-sm font-semibold leading-tight ${completado || activo ? 'text-text' : 'text-muted'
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

        {/* Items */}
        <div className="p-5 sm:p-6">
          <h2 className="mb-3 flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-muted">
            <span aria-hidden className="h-px w-4 bg-primary" />
            Productos consultados
          </h2>
          <div className="divide-y divide-primary/10">
            {items.map((item, i) => (
              <div
                key={i}
                className="flex items-start justify-between gap-4 py-3 first:pt-1 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-heading text-sm font-semibold text-text">{item.nombre}</p>
                  {item.variante && (
                    <p className="mt-0.5 font-mono text-xs text-muted">{item.variante}</p>
                  )}
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {item.cantidad} × {money(item.precio)}
                  </p>
                </div>
                <p className="whitespace-nowrap font-sans text-sm font-bold tabular-nums text-text">
                  {money(item.subtotal ?? item.precio * item.cantidad)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Totales */}
        <div className="space-y-2 border-t border-primary/15 p-5 sm:p-6">
          {totalTransferencia !== null ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-muted">
                    Con transferencia ({descuentoTransferencia}% OFF)
                  </p>
                  <p className="mt-0.5 font-sans text-2xl font-bold tabular-nums text-text">
                    {money(totalTransferencia)}
                  </p>
                </div>
                <span className="bg-green-50 px-2 py-1 font-mono text-xs font-medium text-green-700">
                  Ahorrás {money(ahorro)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-muted">
                <span>Precio con efectivo / tarjeta</span>
                <span className="font-mono font-medium tabular-nums text-text">
                  {money(pedido.total)}
                </span>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between">
              <span className="font-heading font-bold uppercase">Total</span>
              <span className="font-sans text-2xl font-bold tabular-nums text-primary">
                {money(pedido.total)}
              </span>
            </div>
          )}
          {!cancelado && (
            <p className="pt-2 text-xs text-muted">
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