'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Check, ImagePlus, Plus, X } from 'lucide-react'

interface ShowcaseInicial {
  activo: boolean
  etiqueta: string | null
  titulo: string | null
  palabraFondo: string | null
  descripcion: string | null
  items: string[]
  botonTexto: string | null
  botonUrl: string | null
  imagenUrl: string | null
  imagenPublicId: string | null
  imagenEscala?: number
}

interface Props {
  inicial: ShowcaseInicial | null
}

interface ImagenSubida {
  url: string
  publicId: string
}

const MAX_ITEMS = 6
const MAX_BYTES = 4 * 1024 * 1024
const TIPOS_PERMITIDOS = ['image/png', 'image/webp', 'image/jpeg']

const INPUT =
  'w-full border border-primary/30 bg-background px-3 py-2 font-mono text-sm focus:border-primary focus:outline-none'
const ETIQUETA = 'mb-1 block font-mono text-xs uppercase tracking-wider text-muted'

async function borrarSubida(publicId: string) {
  try {
    await fetch('/api/admin/upload', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ publicId }),
    })
  } catch {
    /* best-effort */
  }
}

async function subirImagen(file: File): Promise<ImagenSubida> {
  const fd = new FormData()
  fd.append('file', file)
  fd.append('folder', 'showcase')

  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Error al subir la imagen')
  return { url: data.url, publicId: data.publicId }
}

export function ShowcaseForm({ inicial }: Props) {
  const router = useRouter()

  const [activo, setActivo] = useState(inicial?.activo ?? false)
  const [etiqueta, setEtiqueta] = useState(inicial?.etiqueta ?? '')
  const [titulo, setTitulo] = useState(inicial?.titulo ?? '')
  const [palabraFondo, setPalabraFondo] = useState(inicial?.palabraFondo ?? '')
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '')
  const [items, setItems] = useState<string[]>(inicial?.items ?? [])
  const [botonTexto, setBotonTexto] = useState(inicial?.botonTexto ?? '')
  const [botonUrl, setBotonUrl] = useState(inicial?.botonUrl ?? '')

  const [imagenActual, setImagenActual] = useState<ImagenSubida | null>(
    inicial?.imagenUrl && inicial.imagenPublicId
      ? { url: inicial.imagenUrl, publicId: inicial.imagenPublicId }
      : null
  )
  const [imagenNueva, setImagenNueva] = useState<{ file: File; preview: string } | null>(null)
  const [imagenSubida, setImagenSubida] = useState<ImagenSubida | null>(null)
  const [escala, setEscala] = useState(inicial?.imagenEscala ?? 100)

  const [loading, setLoading] = useState(false)
  const [progreso, setProgreso] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [errorImagen, setErrorImagen] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  const previewRef = useRef<string | null>(null)
  previewRef.current = imagenNueva?.preview ?? null
  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    }
  }, [])

  function marcarCambio() {
    setGuardado(false)
  }

  function elegirImagen(file: File | undefined) {
    if (!file) return
    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      setErrorImagen('Formato no permitido. Usá PNG, WebP o JPG.')
      return
    }
    if (file.size > MAX_BYTES) {
      setErrorImagen('La imagen no puede superar 4MB')
      return
    }
    setErrorImagen(null)
    if (imagenNueva) URL.revokeObjectURL(imagenNueva.preview)
    if (imagenSubida) {
      void borrarSubida(imagenSubida.publicId)
      setImagenSubida(null)
    }
    setImagenNueva({ file, preview: URL.createObjectURL(file) })
    marcarCambio()
  }

  function quitarImagen() {
    if (imagenNueva) URL.revokeObjectURL(imagenNueva.preview)
    if (imagenSubida) {
      void borrarSubida(imagenSubida.publicId)
      setImagenSubida(null)
    }
    setImagenNueva(null)
    setImagenActual(null)
    setErrorImagen(null)
    marcarCambio()
  }

  function agregarItem() {
    if (items.length >= MAX_ITEMS) return
    setItems((prev) => [...prev, ''])
    marcarCambio()
  }

  function actualizarItem(index: number, value: string) {
    setItems((prev) => prev.map((it, i) => (i === index ? value : it)))
    marcarCambio()
  }

  function quitarItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index))
    marcarCambio()
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardado(false)

    const tituloLimpio = titulo.trim()
    const enlaceLimpio = botonUrl.trim()
    const textoBotonLimpio = botonTexto.trim()

    if (activo && !tituloLimpio) {
      setError('Para mostrar el banner necesitás ingresar un título.')
      return
    }
    if (textoBotonLimpio && !enlaceLimpio) {
      setError('Si cargás un texto para el botón, también tenés que poner un enlace.')
      return
    }
    if (
      enlaceLimpio &&
      !((enlaceLimpio.startsWith('/') && !enlaceLimpio.startsWith('//')) || /^https?:\/\//i.test(enlaceLimpio))
    ) {
      setError('El enlace debe empezar con / o con https://')
      return
    }

    setLoading(true)

    try {
      let img = imagenActual
      if (imagenNueva) {
        let subida = imagenSubida
        if (!subida) {
          setProgreso('Subiendo imagen...')
          subida = await subirImagen(imagenNueva.file)
          setImagenSubida(subida)
        }
        img = subida
      }

      setProgreso('Guardando...')
      const res = await fetch('/api/admin/showcase', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activo,
          etiqueta: etiqueta.trim() || null,
          titulo: tituloLimpio || null,
          palabraFondo: palabraFondo.trim() || null,
          descripcion: descripcion.trim() || null,
          items: items.map((x) => x.trim()).filter(Boolean),
          botonTexto: textoBotonLimpio || null,
          botonUrl: enlaceLimpio || null,
          imagenUrl: img?.url ?? null,
          imagenPublicId: img?.publicId ?? null,
          imagenEscala: escala,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar')

      if (imagenNueva) URL.revokeObjectURL(imagenNueva.preview)
      setImagenActual(img)
      setImagenNueva(null)
      setImagenSubida(null)
      setItems((prev) => prev.map((x) => x.trim()).filter(Boolean))
      setGuardado(true)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar')
    } finally {
      setLoading(false)
      setProgreso('')
    }
  }

  const imagenMostrada = imagenNueva?.preview ?? imagenActual?.url ?? null

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      {error && (
        <div className="flex items-start gap-2 border border-red-200 bg-red-50 p-3 font-mono text-sm text-red-600">
          <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-5 border border-primary/20 bg-surface p-4">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={activo}
            onChange={(e) => {
              setActivo(e.target.checked)
              marcarCambio()
            }}
            disabled={loading}
            className="h-4 w-4 accent-primary"
          />
          <span className="font-mono text-sm">Mostrar banner en la home</span>
        </label>

        {/* Imagen */}
        <div>
          <label className={ETIQUETA}>Imagen del producto (recomendado PNG sin fondo)</label>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="relative flex h-40 w-56 flex-shrink-0 items-center justify-center overflow-hidden border border-primary/20 bg-zinc-950 p-3">
              {imagenMostrada ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={imagenMostrada}
                  alt=""
                  className="h-full w-full object-contain"
                  style={{
                    transform: escala !== 100 ? `scale(${escala / 100})` : undefined,
                  }}
                />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center font-mono text-xs text-zinc-400">
                  Sin imagen
                </span>
              )}
            </div>

            <div className="space-y-2">
              <label
                className={`inline-flex cursor-pointer items-center gap-2 border border-primary/30 px-3 py-1.5 font-mono text-xs text-primary transition-colors hover:border-primary ${
                  loading ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <ImagePlus size={14} />
                {imagenMostrada ? 'Cambiar imagen' : 'Elegir imagen'}
                <input
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  disabled={loading}
                  onChange={(e) => {
                    elegirImagen(e.target.files?.[0])
                    e.target.value = ''
                  }}
                  className="hidden"
                />
              </label>

              {imagenMostrada && (
                <div>
                  <button
                    type="button"
                    onClick={quitarImagen}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-red-500 hover:underline disabled:opacity-50"
                  >
                    <X size={12} />
                    Quitar imagen
                  </button>
                </div>
              )}

              {errorImagen && (
                <p className="flex items-start gap-1.5 font-mono text-xs text-red-500">
                  <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
                  {errorImagen}
                </p>
              )}
            </div>
          </div>

          {imagenMostrada && (
            <div className="mt-4">
              <label className="mb-1 block font-mono text-xs uppercase tracking-wider text-muted">
                Tamaño de la imagen: {escala}%
              </label>
              <input
                type="range"
                min={30}
                max={150}
                step={5}
                value={escala}
                onChange={(e) => {
                  setEscala(Number(e.target.value))
                  marcarCambio()
                }}
                disabled={loading}
                className="w-full max-w-xs accent-primary"
              />
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={ETIQUETA}>Etiqueta superior</label>
            <input
              type="text"
              value={etiqueta}
              onChange={(e) => {
                setEtiqueta(e.target.value)
                marcarCambio()
              }}
              maxLength={80}
              disabled={loading}
              placeholder="Ej: INNOVACIÓN · CALIDAD · RENDIMIENTO"
              className={INPUT}
            />
          </div>

          <div>
            <label className={ETIQUETA}>Palabra de fondo (opcional)</label>
            <input
              type="text"
              value={palabraFondo}
              onChange={(e) => {
                setPalabraFondo(e.target.value)
                marcarCambio()
              }}
              maxLength={40}
              disabled={loading}
              placeholder="Ej: AULA GAMING"
              className={INPUT}
            />
          </div>
        </div>

        <div>
          <label className={ETIQUETA}>Título *</label>
          <input
            type="text"
            value={titulo}
            onChange={(e) => {
              setTitulo(e.target.value)
              marcarCambio()
            }}
            maxLength={80}
            disabled={loading}
            placeholder="Ej: AULA F75."
            className={INPUT}
          />
        </div>

        <div>
          <label className={ETIQUETA}>Descripción</label>
          <textarea
            value={descripcion}
            onChange={(e) => {
              setDescripcion(e.target.value)
              marcarCambio()
            }}
            maxLength={400}
            rows={3}
            disabled={loading}
            placeholder="Breve resumen del producto..."
            className={INPUT}
          />
        </div>

        {/* Características */}
        <div className="space-y-2">
          <label className={ETIQUETA}>Características con tilde ✓ (hasta {MAX_ITEMS})</label>

          {items.map((texto, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={texto}
                onChange={(e) => actualizarItem(i, e.target.value)}
                maxLength={120}
                disabled={loading}
                placeholder={`Característica ${i + 1}`}
                className={INPUT}
              />
              <button
                type="button"
                onClick={() => quitarItem(i)}
                disabled={loading}
                aria-label="Quitar característica"
                className="p-2 text-red-400 transition-colors hover:text-red-600 disabled:opacity-40"
              >
                <X size={16} />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={agregarItem}
            disabled={loading || items.length >= MAX_ITEMS}
            className="inline-flex items-center gap-2 border border-primary/30 px-3 py-1.5 font-mono text-xs text-primary transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={14} />
            Agregar característica
          </button>
        </div>

        {/* Botón */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={ETIQUETA}>Texto del botón</label>
            <input
              type="text"
              value={botonTexto}
              onChange={(e) => {
                setBotonTexto(e.target.value)
                marcarCambio()
              }}
              maxLength={40}
              disabled={loading}
              placeholder="Ej: Ver más"
              className={INPUT}
            />
          </div>
          <div>
            <label className={ETIQUETA}>Enlace del botón</label>
            <input
              type="text"
              value={botonUrl}
              onChange={(e) => {
                setBotonUrl(e.target.value)
                marcarCambio()
              }}
              maxLength={300}
              disabled={loading}
              placeholder="/productos/aula-f75"
              className={INPUT}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={loading}
          className="btn-primary px-8 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? progreso || 'Guardando...' : 'Guardar cambios'}
        </button>
        {guardado && !loading && (
          <span className="inline-flex items-center gap-1.5 font-mono text-sm text-green-600">
            <Check size={14} />
            Guardado
          </span>
        )}
      </div>
    </form>
  )
}
