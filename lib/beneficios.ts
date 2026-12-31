import {
  Award,
  BadgeCheck,
  CreditCard,
  MessageCircle,
  Package,
  RotateCcw,
  ShieldCheck,
  Truck,
  Zap,
  type LucideIcon,
} from 'lucide-react'

export const ICONOS_BENEFICIO = [
  { id: 'truck', label: 'Envío (camión)' },
  { id: 'credit-card', label: 'Pago / Tarjeta' },
  { id: 'badge-check', label: 'Productos originales' },
  { id: 'shield-check', label: 'Garantía / Original' },
  { id: 'rotate-ccw', label: 'Cambios / Devoluciones' },
  { id: 'message-circle', label: 'WhatsApp / Atención' },
  { id: 'zap', label: 'Rápido / Inmediato' },
  { id: 'package', label: 'Paquete / Stock' },
  { id: 'award', label: 'Calidad / Destacado' },
] as const

export type IconoBeneficioId = (typeof ICONOS_BENEFICIO)[number]['id']

export interface BeneficioProducto {
  icono: IconoBeneficioId
  texto: string
}

export const MAPA_ICONOS_BENEFICIO: Record<IconoBeneficioId, LucideIcon> = {
  truck: Truck,
  'credit-card': CreditCard,
  'badge-check': BadgeCheck,
  'shield-check': ShieldCheck,
  'rotate-ccw': RotateCcw,
  'message-circle': MessageCircle,
  zap: Zap,
  package: Package,
  award: Award,
}

export function beneficiosPorDefecto(descuentoTransferencia: number): BeneficioProducto[] {
  return [
    { icono: 'truck', texto: 'Envíos a todo el país — se coordina por WhatsApp' },
    {
      icono: 'credit-card',
      texto:
        descuentoTransferencia > 0
          ? `${descuentoTransferencia}% de descuento por transferencia bancaria`
          : 'Descuento por transferencia bancaria',
    },
  ]
}

export function parsearBeneficios(raw: unknown): BeneficioProducto[] | null {
  if (!Array.isArray(raw)) return null
  return raw
    .filter(
      (b): b is { icono?: unknown; texto?: unknown } =>
        typeof b === 'object' && b !== null
    )
    .map((b) => ({
      icono:
        typeof b.icono === 'string' && b.icono in MAPA_ICONOS_BENEFICIO
          ? (b.icono as IconoBeneficioId)
          : 'truck',
      texto: typeof b.texto === 'string' ? b.texto.trim() : '',
    }))
    .filter((b) => b.texto.length > 0)
}
