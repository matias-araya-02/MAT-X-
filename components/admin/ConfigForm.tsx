'use client'

import { useState, useEffect, useRef } from 'react'
import { GripVertical, X } from 'lucide-react'
import {
  ICONOS_BENEFICIO,
  MAPA_ICONOS_BENEFICIO,
  beneficiosPorDefecto,
  parsearBeneficios,
  type BeneficioProducto,
  type IconoBeneficioId,
} from '@/lib/beneficios'

interface BeneficioItemForm extends BeneficioProducto {
  uid: number
}

interface ConfigData {
  descuentoTransferencia: number
  beneficiosProducto?: unknown
}

export default function ConfigForm() {
  const nextUidRef = useRef(1)
  const [descuento, setDescuento] = useState(0)
  const [beneficios, setBeneficios] = useState<BeneficioItemForm[]>([])
  const [arrastrandoUid, setArrastrandoUid] = useState<number | null>(null)
  const [sobreUid, setSobreUid] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const asignarUids = (lista: BeneficioProducto[]): BeneficioItemForm[] =>
    lista.map((b) => ({ ...b, uid: nextUidRef.current++ }))

  useEffect(() => {
    fetch('/api/admin/config')
      .then((r) => r.json())
      .then((data: ConfigData) => {
        setDescuento(data.descuentoTransferencia)
        const parsed = parsearBeneficios(data.beneficiosProducto)
        const lista = parsed ?? beneficiosPorDefecto(data.descuentoTransferencia)
        setBeneficios(asignarUids(lista))
        setLoading(false)
      })
      .catch(() => {
        setMessage({ type: 'error', text: 'Error al cargar configuración' })
        setLoading(false)
      })
  }, [])

  const handleDropBeneficio = (destinoUid: number) => {
    if (arrastrandoUid === null || arrastrandoUid === destinoUid) {
      setArrastrandoUid(null)
      setSobreUid(null)
      return
    }

    setBeneficios((prev) => {
      const origenIdx = prev.findIndex((item) => item.uid === arrastrandoUid)
      const destinoIdx = prev.findIndex((item) => item.uid === destinoUid)
      if (origenIdx === -1 || destinoIdx === -1) return prev

      const nuevaLista = [...prev]
      const [movido] = nuevaLista.splice(origenIdx, 1)
      nuevaLista.splice(destinoIdx, 0, movido)
      return nuevaLista
    })

    setArrastrandoUid(null)
    setSobreUid(null)
  }

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)

    const beneficiosFiltrados = beneficios
      .map((b) => ({ ...b, texto: b.texto.trim() }))
      .filter((b) => b.texto.length > 0)

    const beneficiosPayload: BeneficioProducto[] = beneficiosFiltrados.map(({ icono, texto }) => ({
      icono,
      texto,
    }))

    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          descuentoTransferencia: descuento,
          beneficiosProducto: beneficiosPayload,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Error al guardar')
      }

      setBeneficios(beneficiosFiltrados)
      setMessage({ type: 'success', text: 'Configuración guardada correctamente' })
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Error al guardar' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Descuento por transferencia */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 max-w-xl">
        <h2 className="font-heading text-xl font-bold mb-1">
          Descuento por transferencia
        </h2>
        <p className="text-sm text-zinc-500 mb-4">
          Porcentaje de descuento que se aplica cuando el cliente paga por transferencia bancaria.
          Se muestra en el AnnouncementBar y en el checkout.
        </p>

        <div className="flex items-center gap-3">
          <input
            type="number"
            min={0}
            max={100}
            value={descuento}
            onChange={(e) => setDescuento(Number(e.target.value))}
            className="w-24 border border-zinc-300 rounded-lg px-3 py-2 text-center text-lg font-bold focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary"
          />
          <span className="text-lg font-bold text-zinc-600">%</span>
        </div>
      </div>

      {/* Beneficios en página de producto */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 max-w-3xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-heading text-xl font-bold mb-1">
              Recuadro de beneficios en producto
            </h2>
            <p className="text-sm text-zinc-500">
              Ítems que aparecen debajo del botón &ldquo;Agregar al carrito&rdquo; en cada producto.
            </p>
            {beneficios.length > 1 && (
              <p className="mt-1 font-mono text-xs text-zinc-400">
                Arrastrá desde los puntos para cambiar el orden.
              </p>
            )}
          </div>
          {beneficios.length < 10 && (
            <button
              type="button"
              onClick={() =>
                setBeneficios((prev) => [
                  ...prev,
                  { uid: nextUidRef.current++, icono: 'truck', texto: '' },
                ])
              }
              className="text-xs font-mono text-primary hover:underline whitespace-nowrap pt-1"
            >
              + Agregar ítem
            </button>
          )}
        </div>

        {beneficios.length === 0 ? (
          <p className="text-sm text-zinc-400">
            Sin ítems. Si guardás vacío, el recuadro no se mostrará en los productos.
          </p>
        ) : (
          <div className="space-y-3">
            {beneficios.map((b) => {
              const Icono = MAPA_ICONOS_BENEFICIO[b.icono]
              const estaArrastrando = arrastrandoUid === b.uid
              const esDestino =
                sobreUid === b.uid && arrastrandoUid !== null && arrastrandoUid !== b.uid

              return (
                <div
                  key={b.uid}
                  onDragStart={(e) => {
                    setArrastrandoUid(b.uid)
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', String(b.uid))
                  }}
                  onDragOver={(e) => {
                    if (arrastrandoUid === null) return
                    e.preventDefault()
                    e.dataTransfer.dropEffect = 'move'
                    if (sobreUid !== b.uid) setSobreUid(b.uid)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.currentTarget.removeAttribute('draggable')
                    handleDropBeneficio(b.uid)
                  }}
                  onDragEnd={(e) => {
                    e.currentTarget.removeAttribute('draggable')
                    setArrastrandoUid(null)
                    setSobreUid(null)
                  }}
                  onMouseUp={(e) => {
                    e.currentTarget.removeAttribute('draggable')
                  }}
                  className={`flex items-center gap-2 rounded-lg border-t-2 py-0.5 transition-colors ${
                    estaArrastrando
                      ? 'border-t-transparent opacity-40'
                      : esDestino
                        ? 'border-t-primary bg-primary/5'
                        : 'border-t-transparent'
                  }`}
                >
                  <div
                    aria-label="Arrastrar para reordenar"
                    title="Mantener apretado y arrastrar para reordenar"
                    onMouseDown={(e) => {
                      if (saving || beneficios.length < 2) return
                      e.currentTarget.parentElement?.setAttribute('draggable', 'true')
                    }}
                    className={`shrink-0 p-1 text-zinc-400 transition-colors ${
                      saving || beneficios.length < 2
                        ? 'cursor-default opacity-30'
                        : 'cursor-grab hover:text-zinc-600 active:cursor-grabbing'
                    }`}
                  >
                    <GripVertical size={16} />
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-primary">
                    <Icono size={18} />
                  </div>
                  <select
                    value={b.icono}
                    onChange={(e) =>
                      setBeneficios((prev) =>
                        prev.map((item) =>
                          item.uid === b.uid
                            ? { ...item, icono: e.target.value as IconoBeneficioId }
                            : item
                        )
                      )
                    }
                    aria-label="Ícono del beneficio"
                    className="h-10 rounded-lg border border-zinc-300 bg-white px-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    {ICONOS_BENEFICIO.map((ic) => (
                      <option key={ic.id} value={ic.id}>
                        {ic.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={b.texto}
                    onChange={(e) =>
                      setBeneficios((prev) =>
                        prev.map((item) =>
                          item.uid === b.uid ? { ...item, texto: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Ej: Envíos a todo el país — se coordina por WhatsApp"
                    className="h-10 flex-1 rounded-lg border border-zinc-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setBeneficios((prev) => prev.filter((item) => item.uid !== b.uid))
                    }
                    aria-label="Eliminar ítem"
                    className="p-2 text-zinc-400 hover:text-red-500 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Info WhatsApp */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 max-w-xl">
        <h2 className="font-heading text-xl font-bold mb-1">
          Número de WhatsApp
        </h2>
        <p className="text-sm text-zinc-500 mb-4">
          Número al que se envían los pedidos. Se configura en la variable de entorno{' '}
          <code className="bg-zinc-100 px-1.5 py-0.5 rounded text-xs">NEXT_PUBLIC_WHATSAPP_NUMBER</code>{' '}
          en el archivo <code className="bg-zinc-100 px-1.5 py-0.5 rounded text-xs">.env.local</code>.
        </p>
        <div className="bg-zinc-50 border border-zinc-200 rounded-lg px-4 py-3">
          <p className="text-sm text-zinc-600">
            Número actual:{' '}
            <span className="font-mono font-bold text-zinc-900">
              {process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || 'No configurado'}
            </span>
          </p>
        </div>
      </div>

      {/* Botón guardar */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={saving}
          className="bg-primary text-white font-heading font-bold uppercase px-6 py-3 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Guardando...' : 'Guardar cambios'}
        </button>

        {message && (
          <p
            className={`text-sm font-medium ${
              message.type === 'success' ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {message.type === 'success' ? '✓' : '✗'} {message.text}
          </p>
        )}
      </div>
    </div>
  )
}
