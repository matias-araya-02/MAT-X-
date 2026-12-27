'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { GripVertical, Star } from 'lucide-react'

interface ImagenData {
  id: string
  url: string
  publicId: string
  alt: string
  orden: number
  escala: number
}

interface Props {
  productoId: string
  imagenes: ImagenData[]
  onUpdate: () => void
}

export function ImageUploader({ productoId, imagenes, onUpdate }: Props) {
  const [lista, setLista] = useState<ImagenData[]>(imagenes)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [escalas, setEscalas] = useState<Record<string, number>>({})
  const [arrastrandoId, setArrastrandoId] = useState<string | null>(null)
  const [sobreId, setSobreId] = useState<string | null>(null)
  const [estadoOrden, setEstadoOrden] = useState<'idle' | 'saving' | 'saved'>('idle')
  const timersRef = useRef<Record<string, number>>({})

  useEffect(() => {
    setLista(imagenes)
    setEscalas(Object.fromEntries(imagenes.map((img) => [img.id, img.escala ?? 100])))
  }, [imagenes])

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      Object.values(timers).forEach((t) => window.clearTimeout(t))
    }
  }, [])

  function handleEscalaChange(imagenId: string, nuevaEscala: number) {
    setEscalas((prev) => ({ ...prev, [imagenId]: nuevaEscala }))
    if (timersRef.current[imagenId]) window.clearTimeout(timersRef.current[imagenId])
    timersRef.current[imagenId] = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/admin/upload', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imagenId, escala: nuevaEscala }),
        })
        if (res.ok) onUpdate()
        else setError('Error al guardar el tamaño de la imagen')
      } catch {
        setError('Error de conexión al guardar tamaño')
      }
    }, 250)
  }

  async function guardarOrden(nuevaLista: ImagenData[], listaAnterior: ImagenData[]) {
    setEstadoOrden('saving')
    setError(null)
    try {
      const res = await fetch('/api/admin/upload', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productoId,
          ordenIds: nuevaLista.map((img) => img.id),
        }),
      })
      if (!res.ok) throw new Error('Error al guardar el orden')
      setEstadoOrden('saved')
      onUpdate()
    } catch {
      setLista(listaAnterior)
      setEstadoOrden('idle')
      setError('No se pudo guardar el orden de las imágenes')
    }
  }

  function moverImagen(origenId: string, destinoId: string) {
    if (origenId === destinoId) return
    const origenIdx = lista.findIndex((i) => i.id === origenId)
    const destinoIdx = lista.findIndex((i) => i.id === destinoId)
    if (origenIdx === -1 || destinoIdx === -1) return

    const anterior = lista
    const nueva = [...lista]
    const [movida] = nueva.splice(origenIdx, 1)
    nueva.splice(destinoIdx, 0, movida)

    const reindexada = nueva.map((img, idx) => ({ ...img, orden: idx }))
    setLista(reindexada)
    void guardarOrden(reindexada, anterior)
  }

  function hacerPrincipal(imagenId: string) {
    if (lista.length < 2 || lista[0].id === imagenId) return
    moverImagen(imagenId, lista[0].id)
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    setError(null)

    try {
      for (const file of Array.from(files)) {
        if (file.size > 5 * 1024 * 1024) {
          setError('La imagen no puede superar 5MB')
          continue
        }

        const formData = new FormData()
        formData.append('file', file)
        formData.append('productoId', productoId)

        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          body: formData,
        })

        if (!res.ok) {
          const data = await res.json()
          setError(data.error ?? 'Error al subir imagen')
        }
      }
      onUpdate()
    } catch {
      setError('Error de conexión al subir')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  async function handleDelete(imagenId: string, publicId: string) {
    if (!confirm('¿Eliminar esta imagen?')) return

    try {
      const res = await fetch('/api/admin/upload', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagenId, publicId }),
      })

      if (res.ok) onUpdate()
    } catch {
      setError('Error al eliminar imagen')
    }
  }

  return (
    <div className="border border-primary/20 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-heading text-sm font-bold uppercase tracking-wider">
            Imágenes {lista.length > 0 && `(${lista.length})`}
          </h3>
          {lista.length > 1 && (
            <span className="font-mono text-[11px] text-muted">
              Arrastrá las imágenes para reordenar · la primera es la principal
            </span>
          )}
        </div>
        {estadoOrden === 'saving' && (
          <span className="font-mono text-xs text-primary">Guardando orden...</span>
        )}
        {estadoOrden === 'saved' && (
          <span className="font-mono text-xs text-green-600">Orden guardado</span>
        )}
      </div>

      {/* Grid de imágenes existentes */}
      {lista.length > 0 && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {lista.map((img, idx) => {
            const escala = escalas[img.id] ?? img.escala ?? 100
            const estaArrastrando = arrastrandoId === img.id
            const esDestino =
              sobreId === img.id && arrastrandoId !== null && arrastrandoId !== img.id

            return (
              <div
                key={img.id}
                onDragOver={(e) => {
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  if (sobreId !== img.id) setSobreId(img.id)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  if (arrastrandoId) moverImagen(arrastrandoId, img.id)
                  setArrastrandoId(null)
                  setSobreId(null)
                }}
                className={`border bg-background p-1.5 transition-all ${
                  estaArrastrando
                    ? 'border-primary/40 opacity-40'
                    : esDestino
                      ? 'border-primary bg-primary/5 ring-2 ring-primary'
                      : 'border-primary/10'
                }`}
              >
                <div
                  draggable={estadoOrden !== 'saving' && !uploading}
                  onDragStart={(e) => {
                    setArrastrandoId(img.id)
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', img.id)
                  }}
                  onDragEnd={() => {
                    setArrastrandoId(null)
                    setSobreId(null)
                  }}
                  title="Mantener apretado y arrastrar para reordenar"
                  className="group relative flex aspect-square cursor-grab items-center justify-center overflow-hidden bg-white active:cursor-grabbing"
                >
                  <div
                    className="pointer-events-none relative h-full w-full"
                    style={{
                      transform: escala !== 100 ? `scale(${escala / 100})` : undefined,
                    }}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || 'Producto'}
                      fill
                      className="object-contain p-1"
                      sizes="150px"
                    />
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute left-1 top-1 flex h-5 w-5 items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <GripVertical size={12} />
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(img.id, img.publicId)}
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100"
                    title="Eliminar"
                  >
                    ✕
                  </button>
                  {idx === 0 ? (
                    <span className="absolute bottom-1 left-1 bg-primary px-1.5 py-0.5 font-mono text-[10px] text-white">
                      Principal
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => hacerPrincipal(img.id)}
                      disabled={estadoOrden === 'saving'}
                      className="absolute bottom-1 left-1 inline-flex items-center gap-1 bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white opacity-0 transition-opacity hover:bg-primary group-hover:opacity-100 disabled:opacity-50"
                      title="Usar como imagen principal"
                    >
                      <Star size={10} />
                      Principal
                    </button>
                  )}
                </div>
                <div className="mt-1.5 px-0.5">
                  <label className="block font-mono text-[10px] text-muted">
                    Tamaño: {escala}%
                  </label>
                  <input
                    type="range"
                    min={30}
                    max={150}
                    step={5}
                    value={escala}
                    onChange={(e) => handleEscalaChange(img.id, Number(e.target.value))}
                    aria-label={`Tamaño de imagen ${idx + 1}`}
                    className="w-full accent-primary"
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Upload */}
      <label
        className={`flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-primary/30 p-6 transition-colors hover:border-primary ${
          uploading ? 'pointer-events-none opacity-50' : ''
        }`}
      >
        {uploading ? (
          <div className="flex items-center gap-2">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary/40 border-t-primary" />
            <span className="font-mono text-sm text-muted">Subiendo...</span>
          </div>
        ) : (
          <>
            <span className="mb-1 text-2xl">📷</span>
            <span className="font-mono text-xs text-muted">
              Click o arrastrá imágenes aquí
            </span>
            <span className="mt-1 font-mono text-[10px] text-muted">
              JPG, PNG, WebP · máx 5MB
            </span>
          </>
        )}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleUpload}
          disabled={uploading}
          className="hidden"
        />
      </label>

      {error && (
        <p className="mt-2 font-mono text-xs text-red-500">⚠️ {error}</p>
      )}
    </div>
  )
}
