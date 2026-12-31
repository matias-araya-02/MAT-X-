import type { Config, Pedido } from '@prisma/client'
import { normalizarTelefonoWa } from '@/lib/whatsapp'

interface TelegramPedidoOptions {
  pedido: Pedido
  config: Config | null
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * Envía una notificación automática al bot de Telegram cuando entra una nueva consulta.
 * Nunca lanza excepciones para no bloquear la creación del pedido.
 */
export async function notificarPedidoTelegram({
  pedido,
  config,
}: TelegramPedidoOptions): Promise<{ ok: boolean; skipped?: boolean }> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim()
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim()

  if (!token || !chatId) {
    console.warn('[Telegram] TELEGRAM_BOT_TOKEN o TELEGRAM_CHAT_ID no configurados; se omite el aviso.')
    return { ok: false, skipped: true }
  }

  const items = pedido.items as Array<{
    nombre: string
    variante?: string
    precio: number
    cantidad: number
    subtotal?: number
  }>

  const descuento = config?.descuentoTransferencia ?? 0
  const totalTransferencia =
    descuento > 0 ? Math.round(pedido.total * (1 - descuento / 100)) : null

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? '').replace(/\/$/, '')
  const pedidoUrl = siteUrl ? `${siteUrl}/pedido/${pedido.codigo}` : ''

  const waDigits = pedido.telefono ? normalizarTelefonoWa(pedido.telefono) : ''
  const textoSaludoWa = pedido.nombreCliente
    ? `Hola ${pedido.nombreCliente}! Te escribo de MAT-X por tu pedido #${pedido.numero}.`
    : `Hola! Te escribo de MAT-X por tu pedido #${pedido.numero}.`
  const waClienteUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(textoSaludoWa)}`
    : ''

  const lineasItems = items.map((item) => {
    const variante = item.variante ? ` (${escapeHtml(item.variante)})` : ''
    const subtotal = item.subtotal ?? item.precio * item.cantidad
    return `• ${escapeHtml(item.nombre)}${variante} x${item.cantidad} — $${subtotal.toLocaleString('es-AR')}`
  })

  const lineas: string[] = [
    `<b>Nuevo pedido #${pedido.numero} — MAT-X</b>`,
    '',
  ]

  if (pedido.nombreCliente) {
    lineas.push(`<b>Cliente:</b> ${escapeHtml(pedido.nombreCliente)}`)
  }
  if (pedido.telefono) {
    lineas.push(`<b>WhatsApp:</b> ${escapeHtml(pedido.telefono)}`)
  }
  if (pedido.notas) {
    lineas.push(`<b>Notas:</b> ${escapeHtml(pedido.notas)}`)
  }

  lineas.push('', '<b>Productos:</b>', ...lineasItems, '')
  lineas.push(`<b>Efectivo / tarjeta:</b> $${pedido.total.toLocaleString('es-AR')}`)
  if (totalTransferencia !== null) {
    lineas.push(
      `<b>Transferencia (${descuento}% OFF):</b> $${totalTransferencia.toLocaleString('es-AR')}`
    )
  }

  if (pedidoUrl) {
    lineas.push('', `<b>Pedido:</b> ${escapeHtml(pedidoUrl)}`)
  }

  const botones: Array<{ text: string; url: string }> = []
  if (waClienteUrl) {
    botones.push({ text: 'Abrir WhatsApp del cliente', url: waClienteUrl })
  }
  if (pedidoUrl.startsWith('https://')) {
    botones.push({ text: 'Ver pedido', url: pedidoUrl })
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lineas.join('\n'),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        ...(botones.length > 0 && {
          reply_markup: {
            inline_keyboard: [botones],
          },
        }),
      }),
      signal: AbortSignal.timeout(5000),
    })

    if (!res.ok) {
      const detalle = await res.text().catch(() => '')
      console.error('[Telegram] Error al enviar aviso:', res.status, detalle)
      return { ok: false }
    }

    return { ok: true }
  } catch (error) {
    console.error('[Telegram] Error de red al enviar aviso:', error)
    return { ok: false }
  }
}
