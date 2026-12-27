'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, Check, Highlighter, ImagePlus, X } from 'lucide-react'
import { parsearTextoResaltado } from '@/lib/banner-highlight'

interface BannerInfoData {
  activo: boolean
  imagenUrl: string | null
  imagenPublicId: string | null
  overlay: number
  altura: number
  anchoCompleto: boolean
  marquee: boolean
  texto: string | null
}

interface Props {
  banner: BannerInfoData | null
}

interface ImagenSubida {
  url: string
  publicId: string
}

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
  fd.append('folder', 'banner')

  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Error al subir la imagen')
  return { url: data.url, publicId: data.publicId }
}

export function BannerInfoForm({ banner }: Props) {
  const router = useRouter()

  const [activo, setActivo] = useState(banner?.activo ?? false)
  const [overlay, setOverlay] = useState(banner?.overlay ?? 40)
  const [altura, setAltura] = useState(banner?.altura ?? 140)
  const [anchoCompleto, setAnchoCompleto] = useState(banner?.anchoCompleto ?? true)
  const [marquee, setMarquee] = useState(banner?.marquee ?? true)
  const [texto, setTexto] = useState(banner?.texto ?? '')

  const [imagenActual, setImagenActual] = useState<ImagenSubida | null>(
    banner?.imagenUrl && banner.imagenPublicId
      ? { url: banner.imagenUrl, publicId: banner.imagenPublicId }
      : null
  )
  const [imagenNueva, setImagenNueva] = useState<{ file: File; preview: string } | null>(null)
  const [imagenSubida, setImagenSubida] = useState<ImagenSubida | null>(null)

  const [loading, setLoading] = useState(false)
  const [progreso, setProgreso] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [errorImagen, setErrorImagen] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  const textoInputRef = useRef<HTMLInputElement>(null)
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

  function toggleResaltadoSeleccion() {
    const input = textoInputRef.current
    if (!input) return

    const inicio = input.selectionStart ?? 0
    const fin = input.selectionEnd ?? 0
    if (inicio === fin) {
      input.focus()
      return
    }

    const seleccionado = texto.slice(inicio, fin)
    let nuevoTexto: string
    let nuevoInicio: number
    let nuevoFin: number

    if (seleccionado.startsWith('[') && seleccionado.endsWith(']') && seleccionado.length >= 2) {
      const interno = seleccionado.slice(1, -1)
      nuevoTexto = texto.slice(0, inicio) + interno + texto.slice(fin)
      nuevoInicio = inicio
      nuevoFin = inicio + interno.length
    } else if (texto[inicio - 1] === '[' && texto[fin] === ']') {
      nuevoTexto = texto.slice(0, inicio - 1) + seleccionado + texto.slice(fin + 1)
      nuevoInicio = inicio - 1
      nuevoFin = fin - 1
    } else {
      nuevoTexto = `${texto.slice(0, inicio)}[${seleccionado}]${texto.slice(fin)}`
      nuevoInicio = inicio + 1
      nuevoFin = fin + 1
    }

    setTexto(nuevoTexto)
    marcarCambio()
    requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(nuevoInicio, nuevoFin)
    })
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setGuardado(false)

    const textoLimpio = texto.trim()
    if (activo && !textoLimpio && !imagenActual && !imagenNueva) {
      setError('Para mostrar el banner cargá un texto o una imagen de fondo.')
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
      const res = await fetch('/api/admin/banner-info', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          activo,
          imagenUrl: img?.url ?? null,
          imagenPublicId: img?.publicId ?? null,
          overlay,
          altura,
          anchoCompleto,
          marquee,
          texto: textoLimpio || null,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Error al guardar')

      if (imagenNueva) URL.revokeObjectURL(imagenNueva.preview)
      setImagenActual(img)
      setImagenNueva(null)
      setImagenSubida(null)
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
          <span className="font-mono text-sm">Mostrar banner informativo en la home</span>
        </label>

        {/* Imagen de fondo */}
        <div>
          <label className={ETIQUETA}>Imagen de fondo (opcional)</label>
          <div className="relative h-28 w-full overflow-hidden border border-primary/20 bg-primary">
            {imagenMostrada && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imagenMostrada}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div
              className="absolute inset-0 bg-black"
              style={{ opacity: imagenMostrada ? overlay / 100 : 0 }}
            />
            <div className="relative z-10 flex h-full flex-wrap items-center justify-center gap-x-1 px-4 text-center font-mono text-xs font-bold uppercase tracking-wider text-white">
              {texto.trim()
                ? parsearTextoResaltado(texto.trim()).map((seg, i) =>
                    seg.resaltado ? (
                      <span key={i} className="bg-white px-1.5 py-0.5 text-primary">
                        {seg.texto}
                      </span>
                    ) : (
                      <span key={i}>{seg.texto}</span>
                    )
                  )
                : imagenMostrada
                  ? 'Vista previa de fondo'
                  : 'Fondo violeta por defecto'}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <label
              className={`inline-flex cursor-pointer items-center gap-2 border border-primary/30 px-3 py-1.5 font-mono text-xs text-primary transition-colors hover:border-primary ${
                loading ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <ImagePlus size={14} />
              {imagenMostrada ? 'Cambiar fondo' : 'Elegir imagen de fondo'}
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
              <button
                type="button"
                onClick={quitarImagen}
                disabled={loading}
                className="inline-flex items-center gap-1.5 font-mono text-xs text-red-500 hover:underline disabled:opacity-50"
              >
                <X size={12} />
                Quitar imagen
              </button>
            )}
          </div>

          {errorImagen && (
            <p className="mt-2 flex items-start gap-1.5 font-mono text-xs text-red-500">
              <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
              {errorImagen}
            </p>
          )}
        </div>

        {/* Texto */}
        <div>
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <label className="block font-mono text-xs uppercase tracking-wider text-muted">
              Texto informativo
            </label>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={toggleResaltadoSeleccion}
              disabled={loading}
              title="Seleccioná una palabra o frase en el campo y tocá acá para destacarla con fondo blanco"
              className="inline-flex items-center gap-1.5 border border-primary/30 px-2.5 py-1 font-mono text-xs text-primary transition-colors hover:border-primary disabled:opacity-50"
            >
              <Highlighter size={12} />
              Resaltar selección
            </button>
          </div>
          <input
            ref={textoInputRef}
            type="text"
            value={texto}
            onChange={(e) => {
              setTexto(e.target.value)
              marcarCambio()
            }}
            maxLength={300}
            disabled={loading}
            placeholder="Ej: Envíos a todo el país | [10% OFF] con transferencia | Productos [100%] originales"
            className={INPUT}
          />
          <p className="mt-1 font-mono text-xs text-muted">
            Separá frases con &quot;|&quot; y usá [corchetes] (o el botón &quot;Resaltar selección&quot;) para poner fondo blanco.
          </p>
        </div>

        {/* Controles */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={ETIQUETA}>Altura: {altura}px</label>
            <input
              type="range"
              min={56}
              max={360}
              step={8}
              value={altura}
              onChange={(e) => {
                setAltura(Number(e.target.value))
                marcarCambio()
              }}
              disabled={loading}
              className="w-full accent-primary"
            />
          </div>

          <div>
            <label className={ETIQUETA}>Oscurecimiento del fondo: {overlay}%</label>
            <input
              type="range"
              min={0}
              max={80}
              step={5}
              value={overlay}
              onChange={(e) => {
                setOverlay(Number(e.target.value))
                marcarCambio()
              }}
              disabled={loading}
              className="w-full accent-primary"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={marquee}
              onChange={(e) => {
                setMarquee(e.target.checked)
                marcarCambio()
              }}
              disabled={loading}
              className="h-4 w-4 accent-primary"
            />
            <span className="font-mono text-sm">Texto en movimiento (marquee)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={anchoCompleto}
              onChange={(e) => {
                setAnchoCompleto(e.target.checked)
                marcarCambio()
              }}
              disabled={loading}
              className="h-4 w-4 accent-primary"
            />
            <span className="font-mono text-sm">Ancho completo (de borde a borde)</span>
          </label>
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
