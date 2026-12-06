'use client'

import { useState, useEffect } from 'react'
import { X } from 'lucide-react'
import {
  ICONOS_BENEFICIO,
  MAPA_ICONOS_BENEFICIO,
  beneficiosPorDefecto,
  parsearBeneficios,
  type BeneficioProducto,
  type IconoBeneficioId,
} from '@/lib/beneficios'

interface ConfigData {
  descuentoTransferencia: number
  beneficiosProducto?: unknown
}

export default function ConfigForm() {
  const [descuento, setDescuento] = useState(0)
  const [beneficios, setBeneficios] = useState<BeneficioProducto[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    fetch('/api/admin/config')
      .then((r) => r.json())
      .then((data: ConfigData) => {
        setDescuento(data.descuentoTransferencia)
        const parsed = parsearBeneficios(data.beneficiosProducto)
        setBeneficios(parsed ?? beneficiosPorDefecto(data.descuentoTransferencia))
        setLoading(false)
      })
      .catch(() => {
        setMessage({ type: 'error', text: 'Error al cargar configuración' })
        setLoading(false)
      })
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setMessage(null)

    const beneficiosLimpios = beneficios
      .map((b) => ({ ...b, texto: b.texto.trim() }))
      .filter((b) => b.texto.length > 0)

    try {
      const res = await fetch('/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          descuentoTransferencia: descuento,
          beneficiosProducto: beneficiosLimpios,
        }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Error al guardar')
      }

      setBeneficios(beneficiosLimpios)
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
      <div className="bg-white border border-zinc-200 rounded-xl p-6 max-w-2xl">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-heading text-xl font-bold mb-1">
              Recuadro de beneficios en producto
            </h2>
            <p className="text-sm text-zinc-500">
              Ítems que aparecen debajo del botón &ldquo;Agregar al carrito&rdquo; en cada producto.
            </p>
          </div>
          {beneficios.length < 10 && (
            <button
              type="button"
              onClick={() =>
                setBeneficios((prev) => [...prev, { icono: 'truck', texto: '' }])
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
            {beneficios.map((b, i) => {
              const Icono = MAPA_ICONOS_BENEFICIO[b.icono]
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-primary">
                    <Icono size={18} />
                  </div>
                  <select
                    value={b.icono}
                    onChange={(e) =>
                      setBeneficios((prev) =>
                        prev.map((item, idx) =>
                          idx === i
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
                        prev.map((item, idx) =>
                          idx === i ? { ...item, texto: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Ej: Envíos a todo el país — se coordina por WhatsApp"
                    className="h-10 flex-1 rounded-lg border border-zinc-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setBeneficios((prev) => prev.filter((_, idx) => idx !== i))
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
