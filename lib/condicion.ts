import type { CondicionProducto } from '@prisma/client'

export interface CondicionOpcion {
  id: CondicionProducto
  slug: string
  label: string
  etiquetaCorta: string
  sufijoPedido: string
}

export const CONDICIONES_PRODUCTO: CondicionOpcion[] = [
  {
    id: 'NUEVO',
    slug: 'nuevo',
    label: 'Nuevo',
    etiquetaCorta: 'Nuevo',
    sufijoPedido: '',
  },
  {
    id: 'OPEN_BOX',
    slug: 'open-box',
    label: 'Open box (caja abierta)',
    etiquetaCorta: 'Open box',
    sufijoPedido: ' (Open box)',
  },
  {
    id: 'USADO',
    slug: 'usado',
    label: 'Usado',
    etiquetaCorta: 'Usado',
    sufijoPedido: ' (Usado)',
  },
]

export const CONDICION_META: Record<
  CondicionProducto,
  {
    slug: string
    label: string
    etiquetaCorta: string
    sufijoPedido: string
    badgeClass: string
    panelClass: string
    tituloPanel: string
  }
> = {
  NUEVO: {
    slug: 'nuevo',
    label: 'Nuevo',
    etiquetaCorta: 'Nuevo',
    sufijoPedido: '',
    badgeClass: '',
    panelClass: '',
    tituloPanel: '',
  },
  OPEN_BOX: {
    slug: 'open-box',
    label: 'Open box (caja abierta)',
    etiquetaCorta: 'Open box',
    sufijoPedido: ' (Open box)',
    badgeClass: 'bg-sky-100 text-sky-900 border border-sky-300',
    panelClass: 'border-sky-300 bg-sky-50 text-sky-950',
    tituloPanel: 'Producto Open Box (caja abierta)',
  },
  USADO: {
    slug: 'usado',
    label: 'Usado',
    etiquetaCorta: 'Usado',
    sufijoPedido: ' (Usado)',
    badgeClass: 'bg-zinc-700 text-white',
    panelClass: 'border-zinc-300 bg-zinc-50 text-zinc-800',
    tituloPanel: 'Producto usado',
  },
}

export function nombreConCondicion(
  nombre: string,
  condicion?: CondicionProducto | null
): string {
  if (!condicion || condicion === 'NUEVO') return nombre
  return `${nombre}${CONDICION_META[condicion]?.sufijoPedido ?? ''}`
}
