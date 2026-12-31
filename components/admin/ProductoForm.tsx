'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { CondicionProducto } from '@prisma/client'
import { AlertTriangle, Bold, Camera, Check, List, X } from 'lucide-react'
import { CONDICIONES_PRODUCTO } from '@/lib/condicion'
import { htmlAPasteDescripcion, normalizarTextoPlanoPegado } from '@/lib/descripcion'
import type { OpcionVariante } from '@/lib/variantes'
import {
  VariantesSection,
  type ImagenProductoAdmin,
  type VarianteFormItem,
} from './VariantesSection'

interface Especificacion {
  grupo?: string
  label: string
  value: string
}

interface GrupoEspecificaciones {
  titulo: string
  items: Array<{ label: string; value: string }>
}

function agruparEspecificaciones(specs?: Especificacion[]): GrupoEspecificaciones[] {
  if (!specs || specs.length === 0) return []
  const mapa = new Map<string, Array<{ label: string; value: string }>>()
  for (const s of specs) {
    const titulo = s.grupo?.trim() ?? ''
    if (!mapa.has(titulo)) mapa.set(titulo, [])
    mapa.get(titulo)!.push({ label: s.label, value: s.value })
  }
  return Array.from(mapa.entries()).map(([titulo, items]) => ({ titulo, items }))
}

function aplanarGrupos(grupos: GrupoEspecificaciones[]): Especificacion[] {
  return grupos.flatMap((g) => {
    const titulo = g.titulo.trim()
    return g.items
      .map((it) => ({
        ...(titulo ? { grupo: titulo } : {}),
        label: it.label.trim(),
        value: it.value.trim(),
      }))
      .filter((it) => it.label && it.value)
  })
}

interface Categoria {
  id: string
  nombre: string
}

interface Marca {
  id: string
  nombre: string
}

export interface ProductoFormData {
  id?: string
  nombre: string
  slug: string
  marcaId: string // '' = sin marca
  sku: string
  descripcion: string
  especificaciones?: Especificacion[]
  opcionesVariante?: OpcionVariante[]
  precio: number
  descuento: number
  stock: number
  activo: boolean
  destacado: boolean
  condicion: CondicionProducto
  detalleEstado: string
  categoriaId: string
  variantes: VarianteFormItem[]
}

// Imagen elegida en "Nuevo producto", todavía sin subir
interface ImagenPendiente {
  id: string
  file: File
  preview: string
  subida: boolean
  escala: number
}

interface Props {
  categorias: Categoria[]
  marcas: Marca[]
  producto?: ProductoFormData
  imagenesProducto?: ImagenProductoAdmin[]
  descuentoTransferencia?: number
}

const MAX_BYTES = 5 * 1024 * 1024
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp']

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function ProductoForm({
  categorias,
  marcas,
  producto,
  imagenesProducto = [],
  descuentoTransferencia = 0,
}: Props) {
  const router = useRouter()
  const isEditing = !!producto?.id

  const [form, setForm] = useState<ProductoFormData>({
    nombre: producto?.nombre ?? '',
    slug: producto?.slug ?? '',
    marcaId: producto?.marcaId ?? '',
    sku: producto?.sku ?? '',
    descripcion: producto?.descripcion ?? '',
    especificaciones: producto?.especificaciones ?? [],
    opcionesVariante: producto?.opcionesVariante ?? [],
    precio: producto?.precio ?? 0,
    descuento: producto?.descuento ?? 0,
    stock: producto?.stock ?? 0,
    activo: producto?.activo ?? true,
    destacado: producto?.destacado ?? false,
    condicion: producto?.condicion ?? 'NUEVO',
    detalleEstado: producto?.detalleEstado ?? '',
    categoriaId: producto?.categoriaId ?? categorias[0]?.id ?? '',
    variantes: producto?.variantes ?? [],
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [autoSlug, setAutoSlug] = useState(!isEditing)
  const descripcionRef = useRef<HTMLTextAreaElement>(null)
  const [gruposSpecs, setGruposSpecs] = useState<GrupoEspecificaciones[]>(() =>
    agruparEspecificaciones(producto?.especificaciones)
  )

  // Imágenes (solo al crear; al editar se manejan en ImageUploadSection)
  const [pendientes, setPendientes] = useState<ImagenPendiente[]>([])
  const [errorImagenes, setErrorImagenes] = useState<string | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [progreso, setProgreso] = useState('')

  // Producto ya creado (por si hay que reintentar solo la subida de imágenes)
  const [creado, setCreado] = useState(false)
  const [createdId, setCreatedId] = useState<string | null>(null)

  // Vista previa de precios (misma fórmula que la tienda)
  const descuentoAplicado = Math.min(100, Math.max(0, form.descuento || 0))
  const calcularFinal = (precioBase: number) =>
    descuentoAplicado > 0
      ? Math.round(precioBase * (1 - descuentoAplicado / 100))
      : precioBase
  const calcularTransferencia = (precioFinal: number) =>
    descuentoTransferencia > 0
      ? Math.round(precioFinal * (1 - descuentoTransferencia / 100))
      : null

  const precioBaseValido = form.precio > 0
  const precioFinalPreview = precioBaseValido ? calcularFinal(form.precio) : 0
  const precioTransfPreview = precioBaseValido
    ? calcularTransferencia(precioFinalPreview)
    : null
  const variantesConPrecioPropio = form.variantes.filter(
    (v) => typeof v.precio === 'number' && v.precio > 0
  )

  // Liberar las vistas previas al salir del formulario
  const pendientesRef = useRef(pendientes)
  pendientesRef.current = pendientes
  useEffect(() => {
    return () => pendientesRef.current.forEach((p) => URL.revokeObjectURL(p.preview))
  }, [])

  function updateField<K extends keyof ProductoFormData>(key: K, value: ProductoFormData[K]) {
    setForm((f) => {
      const updated = { ...f, [key]: value }
      if (key === 'nombre' && autoSlug) {
        updated.slug = slugify(value as string)
      }
      return updated
    })
  }

  function insertarEnDescripcion(
    texto: string,
    start: number,
    end: number,
    selStart = start + texto.length,
    selEnd = selStart
  ) {
    const nuevoValor =
      form.descripcion.slice(0, start) + texto + form.descripcion.slice(end)
    updateField('descripcion', nuevoValor)
    requestAnimationFrame(() => {
      const el = descripcionRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(selStart, selEnd)
    })
  }

  function handleDescripcionPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const html = e.clipboardData.getData('text/html')
    const plano = e.clipboardData.getData('text/plain')
    const convertido = html ? htmlAPasteDescripcion(html) : ''
    const texto = convertido || (plano ? normalizarTextoPlanoPegado(plano) : '')
    if (!texto) return

    e.preventDefault()
    const el = e.currentTarget
    const start = el.selectionStart ?? form.descripcion.length
    const end = el.selectionEnd ?? start
    insertarEnDescripcion(texto, start, end)
  }

  function aplicarNegritaDescripcion() {
    const el = descripcionRef.current
    const start = el?.selectionStart ?? form.descripcion.length
    const end = el?.selectionEnd ?? start
    const seleccionado = form.descripcion.slice(start, end)

    if (seleccionado) {
      insertarEnDescripcion(`**${seleccionado}**`, start, end)
    } else {
      insertarEnDescripcion('**texto**', start, end, start + 2, start + 7)
    }
  }

  function aplicarListaDescripcion() {
    const el = descripcionRef.current
    const texto = form.descripcion
    const start = el?.selectionStart ?? texto.length
    const end = el?.selectionEnd ?? start

    const inicioLinea = texto.lastIndexOf('\n', Math.max(0, start - 1)) + 1
    const finBuscado = texto.indexOf('\n', end)
    const finLinea = finBuscado === -1 ? texto.length : finBuscado

    const bloque = texto.slice(inicioLinea, finLinea)
    const lineas = bloque.split('\n')
    const todasTienen = lineas.every((l) => /^\s*[-*•]\s+/.test(l))
    const transformadas = lineas
      .map((l) => (todasTienen ? l.replace(/^\s*[-*•]\s+/, '') : `- ${l}`))
      .join('\n')

    insertarEnDescripcion(
      transformadas,
      inicioLinea,
      finLinea,
      inicioLinea + transformadas.length,
      inicioLinea + transformadas.length
    )
  }

  // Variantes y opciones
  function handleVariantesChange(
    nuevasOpciones: OpcionVariante[],
    nuevasVariantes: VarianteFormItem[]
  ) {
    setForm((f) => ({
      ...f,
      opcionesVariante: nuevasOpciones,
      variantes: nuevasVariantes,
    }))
  }

  // Especificaciones agrupadas por sección
  function addGrupoSpec() {
    setGruposSpecs((prev) => [...prev, { titulo: '', items: [{ label: '', value: '' }] }])
  }

  function updateGrupoTitulo(grupoIdx: number, titulo: string) {
    setGruposSpecs((prev) => prev.map((g, i) => (i === grupoIdx ? { ...g, titulo } : g)))
  }

  function removeGrupoSpec(grupoIdx: number) {
    setGruposSpecs((prev) => prev.filter((_, i) => i !== grupoIdx))
  }

  function addSpecItem(grupoIdx: number) {
    setGruposSpecs((prev) =>
      prev.map((g, i) =>
        i === grupoIdx ? { ...g, items: [...g.items, { label: '', value: '' }] } : g
      )
    )
  }

  function updateSpecItem(
    grupoIdx: number,
    itemIdx: number,
    field: 'label' | 'value',
    value: string
  ) {
    setGruposSpecs((prev) =>
      prev.map((g, i) =>
        i === grupoIdx
          ? {
              ...g,
              items: g.items.map((it, j) => (j === itemIdx ? { ...it, [field]: value } : it)),
            }
          : g
      )
    )
  }

  function removeSpecItem(grupoIdx: number, itemIdx: number) {
    setGruposSpecs((prev) =>
      prev
        .map((g, i) =>
          i === grupoIdx ? { ...g, items: g.items.filter((_, j) => j !== itemIdx) } : g
        )
        .filter((g) => g.items.length > 0)
    )
  }

  // Imágenes pendientes
  function agregarArchivos(files: File[]) {
    const errores: string[] = []
    const nuevos: ImagenPendiente[] = []

    for (const file of files) {
      if (!TIPOS_PERMITIDOS.includes(file.type)) {
        errores.push(`${file.name}: formato no permitido`)
        continue
      }
      if (file.size > MAX_BYTES) {
        errores.push(`${file.name}: supera 5MB`)
        continue
      }
      nuevos.push({
        id: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
        subida: false,
        escala: 100,
      })
    }

    if (nuevos.length > 0) setPendientes((p) => [...p, ...nuevos])
    setErrorImagenes(errores.length > 0 ? errores.join(' · ') : null)
  }

  function quitarPendiente(id: string) {
    setPendientes((prev) => {
      const item = prev.find((p) => p.id === id)
      if (item) URL.revokeObjectURL(item.preview)
      return prev.filter((p) => p.id !== id)
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const opcionesLimpias = (form.opcionesVariante ?? [])
        .filter((op) => op.nombre.trim() && op.valores.length > 0)
        .map((op) => ({
          nombre: op.nombre.trim(),
          tipo: op.tipo,
          valores: op.valores.map((v) => ({
            valor: v.valor.trim(),
            ...(op.tipo === 'color' && v.hex ? { hex: v.hex } : {}),
          })),
        }))

      const idsImagenValidos = new Set(imagenesProducto.map((img) => img.id))
      const variantesLimpias = form.variantes.map((v, idx) => ({
        ...(v.id ? { id: v.id } : {}),
        nombre: v.nombre.trim(),
        precio: v.precio ?? null,
        stock: v.stock,
        orden: idx,
        atributos: v.atributos && Object.keys(v.atributos).length > 0 ? v.atributos : null,
        imagenId:
          isEditing && v.imagenId && idsImagenValidos.has(v.imagenId)
            ? v.imagenId
            : null,
      }))

      // ── Edición: igual que antes (las imágenes se manejan aparte) ──
      if (isEditing) {
        const specsLimpias = aplanarGrupos(gruposSpecs)

        const payload = {
          ...form,
          marcaId: form.marcaId || null,
          sku: form.sku || null,
          descripcion: form.descripcion || null,
          detalleEstado:
            form.condicion === 'NUEVO' ? null : form.detalleEstado.trim() || null,
          especificaciones: specsLimpias,
          opcionesVariante: opcionesLimpias,
          descuento: form.descuento || null,
          variantes: variantesLimpias,
        }

        const res = await fetch(`/api/admin/productos/${producto!.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await res.json()

        if (!res.ok) {
          setError(data.error ?? 'Error al guardar')
          return
        }

        router.push('/admin/productos')
        router.refresh()
        return
      }

      // ── Creación ──
      // Caso raro: el producto ya se creó pero no se pudo leer su id
      if (creado && !createdId) {
        router.push('/admin/productos')
        router.refresh()
        return
      }

      let productoId = createdId

      // 1) Crear el producto (se salta si es un reintento de subida)
      if (!productoId) {
        setProgreso('Creando producto...')

        const specsLimpias = aplanarGrupos(gruposSpecs)

        const payload = {
          ...form,
          marcaId: form.marcaId || null,
          sku: form.sku || null,
          descripcion: form.descripcion || null,
          detalleEstado:
            form.condicion === 'NUEVO' ? null : form.detalleEstado.trim() || null,
          especificaciones: specsLimpias,
          opcionesVariante: opcionesLimpias,
          descuento: form.descuento || null,
          variantes: variantesLimpias,
        }

        const res = await fetch('/api/admin/productos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const data = await res.json()

        if (!res.ok) {
          setError(data.error ?? 'Error al guardar')
          return
        }

        setCreado(true)
        productoId = data.producto?.id ?? data.id ?? null
        setCreatedId(productoId)

        if (!productoId && pendientes.length > 0) {
          setError(
            'El producto se creó, pero no pude obtener su id para subir las imágenes. Cargalas desde la pantalla de edición.'
          )
          return
        }
      }

      // 2) Subir las imágenes pendientes, en orden (la primera queda como principal)
      const porSubir = pendientes.filter((p) => !p.subida)
      const fallidas: string[] = []

      for (let i = 0; i < porSubir.length; i++) {
        const item = porSubir[i]
        setProgreso(`Subiendo imágenes (${i + 1}/${porSubir.length})...`)

        const fd = new FormData()
        fd.append('file', item.file)
        fd.append('productoId', productoId!)
        fd.append('escala', String(item.escala))

        try {
          const res = await fetch('/api/admin/upload', { method: 'POST', body: fd })
          if (res.ok) {
            setPendientes((prev) =>
              prev.map((p) => (p.id === item.id ? { ...p, subida: true } : p))
            )
          } else {
            fallidas.push(item.file.name)
          }
        } catch {
          fallidas.push(item.file.name)
        }
      }

      if (fallidas.length > 0) {
        setError(
          `El producto se creó, pero no se pudieron subir: ${fallidas.join(', ')}. ` +
            'Podés reintentar con el botón o cargarlas desde la edición del producto.'
        )
        return
      }

      router.push('/admin/productos')
      router.refresh()
    } catch {
      setError('Error de conexión')
    } finally {
      setLoading(false)
      setProgreso('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      {error && (
        <div className="flex items-start gap-2 bg-red-50 border border-red-200 p-3 font-mono text-sm text-red-600">
          <AlertTriangle size={16} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Imágenes (solo al crear) */}
      {!isEditing && (
        <div className="border border-primary/20 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading font-bold text-sm uppercase tracking-wider">
              Imágenes {pendientes.length > 0 && `(${pendientes.length})`}
            </h3>
          </div>

          {pendientes.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {pendientes.map((img, i) => (
                <div key={img.id} className="border border-primary/10 bg-background p-1.5">
                  <div className="relative group aspect-square overflow-hidden bg-white flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.preview}
                      alt={img.file.name}
                      className="h-full w-full object-contain p-1"
                      style={{
                        transform: img.escala !== 100 ? `scale(${img.escala / 100})` : undefined,
                      }}
                    />
                    {!img.subida && !loading && (
                      <button
                        type="button"
                        onClick={() => quitarPendiente(img.id)}
                        className="absolute top-1 right-1 bg-red-500 text-white w-5 h-5 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Quitar"
                        aria-label={`Quitar ${img.file.name}`}
                      >
                        <X size={12} />
                      </button>
                    )}
                    {img.subida && (
                      <span className="absolute top-1 right-1 bg-green-600 text-white w-5 h-5 rounded-full flex items-center justify-center">
                        <Check size={12} />
                      </span>
                    )}
                    {i === 0 && (
                      <span className="absolute bottom-1 left-1 bg-primary text-white font-mono text-[10px] px-1.5 py-0.5">
                        Principal
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 px-0.5">
                    <label className="block font-mono text-[10px] text-muted">
                      Tamaño: {img.escala}%
                    </label>
                    <input
                      type="range"
                      min={30}
                      max={150}
                      step={5}
                      value={img.escala}
                      disabled={loading || img.subida}
                      onChange={(e) => {
                        const val = Number(e.target.value)
                        setPendientes((prev) =>
                          prev.map((p) => (p.id === img.id ? { ...p, escala: val } : p))
                        )
                      }}
                      aria-label={`Tamaño de ${img.file.name}`}
                      className="w-full accent-primary"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <label
            onDragOver={(e) => {
              e.preventDefault()
              setArrastrando(true)
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => {
              e.preventDefault()
              setArrastrando(false)
              agregarArchivos(Array.from(e.dataTransfer.files))
            }}
            className={`flex flex-col items-center justify-center border-2 border-dashed p-6 cursor-pointer transition-colors ${
              arrastrando ? 'border-primary bg-primary/5' : 'border-primary/30 hover:border-primary'
            } ${loading ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <Camera size={24} className="mb-1 text-primary" />
            <span className="font-mono text-xs text-muted">
              Click o arrastrá imágenes aquí
            </span>
            <span className="font-mono text-[10px] text-muted mt-1">
              JPG, PNG, WebP · máx 5MB · la primera es la principal
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={loading}
              onChange={(e) => {
                agregarArchivos(Array.from(e.target.files ?? []))
                e.target.value = ''
              }}
              className="hidden"
            />
          </label>

          {errorImagenes && (
            <p className="flex items-center gap-1.5 font-mono text-xs text-red-500 mt-2">
              <AlertTriangle size={12} className="flex-shrink-0" />
              {errorImagenes}
            </p>
          )}
        </div>
      )}

      {/* Nombre + Slug */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Nombre *
          </label>
          <input
            type="text"
            value={form.nombre}
            onChange={(e) => updateField('nombre', e.target.value)}
            required
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
            placeholder="Teclado Mecánico 75%"
          />
        </div>
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Slug (URL) *
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={form.slug}
              onChange={(e) => { setAutoSlug(false); updateField('slug', e.target.value) }}
              required
              className="flex-1 bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
              placeholder="teclado-mecanico-75"
            />
            {!autoSlug && (
              <button
                type="button"
                onClick={() => { setAutoSlug(true); updateField('slug', slugify(form.nombre)) }}
                className="font-mono text-xs text-primary px-2 hover:underline whitespace-nowrap"
              >
                Auto
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Categoría + Marca + SKU */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Categoría *
          </label>
          <select
            value={form.categoriaId}
            onChange={(e) => updateField('categoriaId', e.target.value)}
            required
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
          >
            {categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>{cat.nombre}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Marca
          </label>
          <select
            value={form.marcaId}
            onChange={(e) => updateField('marcaId', e.target.value)}
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
          >
            <option value="">Sin marca</option>
            {marcas.map((m) => (
              <option key={m.id} value={m.id}>{m.nombre}</option>
            ))}
          </select>
          {marcas.length === 0 && (
            <p className="font-mono text-xs text-muted mt-1">
              Todavía no hay marcas.{' '}
              <Link href="/admin/marcas/nueva" className="text-primary hover:underline">
                Crear una
              </Link>
            </p>
          )}
        </div>
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            SKU
          </label>
          <input
            type="text"
            value={form.sku}
            onChange={(e) => updateField('sku', e.target.value)}
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
            placeholder="TEC-MX-PRO-75"
          />
        </div>
      </div>

      {/* Descripción */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label className="block font-mono text-xs text-muted uppercase tracking-wider">
            Descripción
          </label>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={aplicarNegritaDescripcion}
              title="Negrita (**texto**)"
              className="inline-flex items-center gap-1 border border-primary/30 px-2 py-0.5 font-mono text-[11px] text-muted hover:border-primary hover:text-primary transition-colors"
            >
              <Bold size={11} />
              Negrita
            </button>
            <button
              type="button"
              onClick={aplicarListaDescripcion}
              title="Ítem de lista (- texto)"
              className="inline-flex items-center gap-1 border border-primary/30 px-2 py-0.5 font-mono text-[11px] text-muted hover:border-primary hover:text-primary transition-colors"
            >
              <List size={11} />
              Lista
            </button>
          </div>
        </div>
        <textarea
          ref={descripcionRef}
          value={form.descripcion}
          onChange={(e) => updateField('descripcion', e.target.value)}
          onPaste={handleDescripcionPaste}
          rows={6}
          className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary resize-y"
          placeholder="Descripción del producto... (podés pegar listas desde la web, Word o Docs)"
        />
        <p className="font-mono text-[11px] text-muted mt-1">
          Al pegar listas o negritas se conservan automáticamente. También podés escribir{' '}
          <span className="text-text">- ítem</span> y{' '}
          <span className="text-text">**negrita**</span>.
        </p>
      </div>

      {/* Precio + Descuento + Stock */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Precio (ARS) *
          </label>
          <input
            type="number"
            value={form.precio || ''}
            onChange={(e) => updateField('precio', parseInt(e.target.value) || 0)}
            required
            min={1}
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
            placeholder="75000"
          />
        </div>
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Descuento (%)
          </label>
          <input
            type="number"
            value={form.descuento || ''}
            onChange={(e) => updateField('descuento', parseInt(e.target.value) || 0)}
            min={0}
            max={100}
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
            placeholder="0"
          />
        </div>
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Stock base
          </label>
          <input
            type="number"
            value={form.stock}
            onChange={(e) => updateField('stock', parseInt(e.target.value) || 0)}
            min={0}
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
            placeholder="0"
          />
          {form.variantes.length > 0 && (
            <p className="flex items-center gap-1.5 font-mono text-xs text-muted mt-1">
              <AlertTriangle size={12} className="flex-shrink-0" />
              Con variantes, el stock se usa de las variantes
            </p>
          )}
        </div>
      </div>

      {/* Vista previa de precio final (con y sin transferencia) */}
      {(precioBaseValido || variantesConPrecioPropio.length > 0) && (
        <div className="border border-primary/20 bg-surface/40 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-muted">
              Vista previa del precio final
            </span>
            {descuentoAplicado > 0 && (
              <span className="badge-discount !px-1.5 !py-0.5 !text-[10px]">
                -{descuentoAplicado}% dto. producto
              </span>
            )}
          </div>

          {precioBaseValido && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-background border border-primary/15 px-3 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
                  Sin transferencia
                </p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-sans text-xl font-bold leading-none text-text">
                    ${precioFinalPreview.toLocaleString('es-AR')}
                  </span>
                  {descuentoAplicado > 0 && (
                    <span className="font-mono text-xs text-muted line-through">
                      ${form.precio.toLocaleString('es-AR')}
                    </span>
                  )}
                </div>
                {descuentoAplicado > 0 && (
                  <p className="font-mono text-[11px] text-muted mt-1">
                    Ahorro: ${(form.precio - precioFinalPreview).toLocaleString('es-AR')}
                  </p>
                )}
              </div>

              <div className="bg-green-50/70 border border-green-200 px-3 py-2.5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-green-700 mb-1">
                  {descuentoTransferencia > 0
                    ? `Con transferencia (-${descuentoTransferencia}%)`
                    : 'Con transferencia'}
                </p>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-sans text-xl font-bold leading-none text-green-700">
                    ${(precioTransfPreview ?? precioFinalPreview).toLocaleString('es-AR')}
                  </span>
                  {precioTransfPreview !== null && precioTransfPreview < precioFinalPreview && (
                    <span className="font-mono text-xs text-green-700/70 line-through">
                      ${precioFinalPreview.toLocaleString('es-AR')}
                    </span>
                  )}
                </div>
                <p className="font-mono text-[11px] text-green-700/80 mt-1">
                  {descuentoTransferencia > 0
                    ? 'Acumulado sobre el precio con descuento'
                    : 'Sin descuento por transferencia configurado'}
                </p>
              </div>
            </div>
          )}

          {variantesConPrecioPropio.length > 0 && (
            <div className="border-t border-primary/10 pt-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1.5">
                Variantes con precio propio
              </p>
              <div className="space-y-1">
                {variantesConPrecioPropio.map((v, idx) => {
                  const base = v.precio!
                  const finalVar = calcularFinal(base)
                  const transfVar = calcularTransferencia(finalVar)
                  return (
                    <div
                      key={v.id ?? `${v.nombre}-${idx}`}
                      className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-xs"
                    >
                      <span className="text-text truncate">{v.nombre || 'Variante'}</span>
                      <span className="flex flex-wrap items-baseline gap-2 shrink-0">
                        <span className="font-bold text-text">
                          ${finalVar.toLocaleString('es-AR')}
                        </span>
                        {transfVar !== null && (
                          <span className="text-green-700">
                            ↳ ${transfVar.toLocaleString('es-AR')} transf.
                          </span>
                        )}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Condición y estado del producto */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
            Condición
          </label>
          <select
            value={form.condicion}
            onChange={(e) => updateField('condicion', e.target.value as CondicionProducto)}
            className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
          >
            {CONDICIONES_PRODUCTO.map((op) => (
              <option key={op.id} value={op.id}>
                {op.label}
              </option>
            ))}
          </select>
        </div>

        {form.condicion !== 'NUEVO' && (
          <div className="md:col-span-2">
            <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
              Detalle del estado (opcional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={form.detalleEstado}
              onChange={(e) => updateField('detalleEstado', e.target.value)}
              className="w-full bg-background border border-primary/30 px-3 py-2 font-mono text-sm focus:outline-none focus:border-primary"
              placeholder={
                form.condicion === 'OPEN_BOX'
                  ? 'Ej: Caja abierta para exhibición, sin uso, accesorios completos'
                  : 'Ej: Estética 9/10, incluye caja y cable original, sin detalles'
              }
            />
          </div>
        )}
      </div>

      {/* Toggles */}
      <div className="flex gap-6">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.activo}
            onChange={(e) => updateField('activo', e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span className="font-mono text-sm">Activo (visible en tienda)</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.destacado}
            onChange={(e) => updateField('destacado', e.target.checked)}
            className="accent-primary w-4 h-4"
          />
          <span className="font-mono text-sm">Destacado (aparece en home)</span>
        </label>
      </div>

      {/* Variantes */}
      <VariantesSection
        opciones={form.opcionesVariante ?? []}
        variantes={form.variantes}
        imagenes={imagenesProducto}
        isEditing={isEditing}
        onChange={handleVariantesChange}
      />

      {/* Especificaciones */}
      <div className="border border-primary/20 p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-heading font-bold text-sm uppercase tracking-wider">
            Especificaciones {gruposSpecs.length > 0 && `(${gruposSpecs.length})`}
          </h3>
          <button
            type="button"
            onClick={addGrupoSpec}
            className="font-mono text-xs text-primary hover:underline"
          >
            + Agregar sección
          </button>
        </div>

        {gruposSpecs.length === 0 ? (
          <p className="font-mono text-xs text-muted">
            Opcional. Agregá secciones como General, Rendimiento o Diseño con sus características.
          </p>
        ) : (
          <div className="space-y-4">
            {gruposSpecs.map((grupo, gi) => (
              <div key={gi} className="border border-primary/15 bg-surface/30 p-3 space-y-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block font-mono text-xs text-muted uppercase tracking-wider mb-1">
                      Sección (opcional)
                    </label>
                    <input
                      type="text"
                      value={grupo.titulo}
                      onChange={(e) => updateGrupoTitulo(gi, e.target.value)}
                      className="w-full bg-background border border-primary/30 px-2.5 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
                      placeholder="Ej: Rendimiento, Diseño, General (dejalo vacío para arriba)"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => addSpecItem(gi)}
                    className="font-mono text-xs text-primary hover:underline pb-2 whitespace-nowrap"
                  >
                    + Agregar dato
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGrupoSpec(gi)}
                    className="text-red-400 hover:text-red-600 pb-2"
                    title="Eliminar sección"
                    aria-label="Eliminar sección"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="space-y-2">
                  {grupo.items.map((spec, ii) => (
                    <div key={ii} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-end">
                      <div>
                        <label className="block font-mono text-xs text-muted mb-1">
                          Característica
                        </label>
                        <input
                          type="text"
                          value={spec.label}
                          onChange={(e) => updateSpecItem(gi, ii, 'label', e.target.value)}
                          required
                          className="w-full bg-background border border-primary/30 px-2 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
                          placeholder="DPI máximo"
                        />
                      </div>
                      <div>
                        <label className="block font-mono text-xs text-muted mb-1">Valor</label>
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) => updateSpecItem(gi, ii, 'value', e.target.value)}
                          required
                          className="w-full bg-background border border-primary/30 px-2 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
                          placeholder="24.000 DPI"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeSpecItem(gi, ii)}
                        className="text-red-400 hover:text-red-600 pb-2"
                        title="Eliminar dato"
                        aria-label="Eliminar dato"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Acciones */}
      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="btn-primary px-8 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {loading
            ? progreso || 'Guardando...'
            : isEditing
              ? 'Guardar cambios'
              : createdId
                ? 'Reintentar subida'
                : 'Crear producto'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          disabled={loading}
          className="font-mono text-sm text-muted hover:text-text px-4 py-2"
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}
