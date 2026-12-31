'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CondicionProducto } from '@prisma/client'
import { GripVertical, Package } from 'lucide-react'
import { ToggleProductoActivo } from '@/components/admin/ToggleProductoActivo'
import { CONDICION_META } from '@/lib/condicion'

export interface ProductoFila {
  id: string
  nombre: string
  sku: string | null
  categoriaNombre: string
  precio: number
  descuento: number | null
  stockTotal: number
  destacado: boolean
  activo: boolean
  condicion: CondicionProducto
  imagenUrl: string | null
}

interface Props {
  productosIniciales: ProductoFila[]
}

export function ProductosTable({ productosIniciales }: Props) {
  const router = useRouter()
  const [productos, setProductos] = useState<ProductoFila[]>(productosIniciales)
  const [arrastrandoId, setArrastrandoId] = useState<string | null>(null)
  const [sobreId, setSobreId] = useState<string | null>(null)
  const [estadoOrden, setEstadoOrden] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [eliminandoId, setEliminandoId] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)

  useEffect(() => {
    setProductos(productosIniciales)
  }, [productosIniciales])

  async function guardarOrden(nuevaLista: ProductoFila[], listaAnterior: ProductoFila[]) {
    setEstadoOrden('saving')
    setErrorAccion(null)
    try {
      const res = await fetch('/api/admin/productos/reordenar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: nuevaLista.map((p) => p.id) }),
      })
      if (!res.ok) throw new Error('Error al guardar el orden')
      setEstadoOrden('saved')
      router.refresh()
    } catch {
      setProductos(listaAnterior)
      setEstadoOrden('error')
      setErrorAccion('No se pudo guardar el nuevo orden.')
    }
  }

  function handleDrop(destinoId: string) {
    if (!arrastrandoId || arrastrandoId === destinoId) {
      setArrastrandoId(null)
      setSobreId(null)
      return
    }

    const origenIdx = productos.findIndex((p) => p.id === arrastrandoId)
    const destinoIdx = productos.findIndex((p) => p.id === destinoId)
    if (origenIdx === -1 || destinoIdx === -1) {
      setArrastrandoId(null)
      setSobreId(null)
      return
    }

    const anterior = productos
    const nuevaLista = [...productos]
    const [movido] = nuevaLista.splice(origenIdx, 1)
    nuevaLista.splice(destinoIdx, 0, movido)

    setProductos(nuevaLista)
    setArrastrandoId(null)
    setSobreId(null)
    void guardarOrden(nuevaLista, anterior)
  }

  async function handleEliminar(p: ProductoFila) {
    if (!confirm(`¿Eliminar el producto "${p.nombre}"? Esta acción no se puede deshacer.`)) {
      return
    }

    setEliminandoId(p.id)
    setErrorAccion(null)
    try {
      const res = await fetch(`/api/admin/productos/${p.id}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setErrorAccion(data.error ?? 'No se pudo eliminar el producto.')
        return
      }
      setProductos((prev) => prev.filter((item) => item.id !== p.id))
      router.refresh()
    } catch {
      setErrorAccion('Error de conexión al eliminar el producto.')
    } finally {
      setEliminandoId(null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted">
        <span>Arrastrá cualquier fila para cambiar el orden de la lista.</span>
        {estadoOrden === 'saving' && <span className="text-primary">Guardando orden...</span>}
        {estadoOrden === 'saved' && <span className="text-green-600">Orden guardado</span>}
        {errorAccion && <span className="text-red-500">{errorAccion}</span>}
      </div>

      <div className="overflow-x-auto border border-primary/20 bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-primary/10">
              <th className="w-10 px-2 py-3 text-left font-mono text-xs uppercase text-muted">
                <span className="sr-only">Orden</span>
              </th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Producto</th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Categoría</th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Precio</th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Stock</th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Destacado</th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Activo</th>
              <th className="px-4 py-3 text-left font-mono text-xs uppercase text-muted">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => {
              const precioFinal = p.descuento
                ? Math.round(p.precio * (1 - p.descuento / 100))
                : p.precio
              const estaArrastrando = arrastrandoId === p.id
              const esDestino = sobreId === p.id && arrastrandoId !== null && arrastrandoId !== p.id

              return (
                <tr
                  key={p.id}
                  draggable={estadoOrden !== 'saving' && eliminandoId !== p.id}
                  onDragStart={(e) => {
                    setArrastrandoId(p.id)
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', p.id)
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    if (sobreId !== p.id) setSobreId(p.id)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    handleDrop(p.id)
                  }}
                  onDragEnd={() => {
                    setArrastrandoId(null)
                    setSobreId(null)
                  }}
                  className={`border-b border-primary/10 transition-colors ${
                    estaArrastrando
                      ? 'opacity-40'
                      : esDestino
                        ? 'border-t-2 border-t-primary bg-primary/5'
                        : 'hover:bg-background'
                  }`}
                >
                  <td
                    className="cursor-grab px-2 py-3 text-muted active:cursor-grabbing"
                    title="Mantener apretado y arrastrar para reordenar"
                  >
                    <GripVertical size={16} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border border-primary/15 bg-background">
                        {p.imagenUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.imagenUrl}
                            alt={p.nombre}
                            className="h-full w-full object-contain p-0.5"
                          />
                        ) : (
                          <Package size={16} className="text-muted/50" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="max-w-[180px] truncate font-heading text-sm font-semibold">
                            {p.nombre}
                          </p>
                          {p.condicion !== 'NUEVO' && (
                            <span
                              className={`shrink-0 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase leading-none ${CONDICION_META[p.condicion].badgeClass}`}
                            >
                              {CONDICION_META[p.condicion].etiquetaCorta}
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-xs text-muted">{p.sku ?? '—'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted">{p.categoriaNombre}</td>
                  <td className="px-4 py-3">
                    <p className="font-mono text-sm font-bold">${precioFinal.toLocaleString('es-AR')}</p>
                    {p.descuento ? (
                      <p className="font-mono text-xs text-muted line-through">
                        ${p.precio.toLocaleString('es-AR')}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`font-mono text-xs font-bold ${
                        p.stockTotal <= 0
                          ? 'text-red-500'
                          : p.stockTotal < 5
                            ? 'text-yellow-600'
                            : 'text-green-600'
                      }`}
                    >
                      {p.stockTotal}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-sm">{p.destacado ? '⭐' : '—'}</td>
                  <td className="px-4 py-3">
                    <ToggleProductoActivo productoId={p.id} activo={p.activo} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/productos/${p.id}/editar`}
                        className="font-mono text-xs text-primary hover:underline"
                      >
                        Editar
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleEliminar(p)}
                        disabled={eliminandoId === p.id}
                        className="font-mono text-xs text-red-500 hover:underline disabled:opacity-50"
                      >
                        {eliminandoId === p.id ? 'Eliminando...' : 'Eliminar'}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
