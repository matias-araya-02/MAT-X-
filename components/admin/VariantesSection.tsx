'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react'
import {
  type AtributosVariante,
  type OpcionVariante,
  type TipoOpcionVariante,
  buscarHexOpcion,
  claveAtributos,
  esColorClaro,
  generarCombinaciones,
  nombreDesdeAtributos,
} from '@/lib/variantes'

export interface VarianteFormItem {
  id?: string
  nombre: string
  precio: number | null
  stock: number
  orden: number
  atributos: AtributosVariante | null
  imagenId: string | null
}

export interface ImagenProductoAdmin {
  id: string
  url: string
  publicId: string
  alt: string
  orden: number
  escala: number
}

interface Props {
  opciones: OpcionVariante[]
  variantes: VarianteFormItem[]
  imagenes: ImagenProductoAdmin[]
  isEditing: boolean
  onChange: (opciones: OpcionVariante[], variantes: VarianteFormItem[]) => void
}

const SUGERENCIAS_OPCION: Array<{ nombre: string; tipo: TipoOpcionVariante }> = [
  { nombre: 'Color', tipo: 'color' },
  { nombre: 'Tamaño', tipo: 'texto' },
  { nombre: 'Largo', tipo: 'texto' },
  { nombre: 'Switch', tipo: 'texto' },
  { nombre: 'Layout', tipo: 'texto' },
]

function sincronizarVariantesConOpciones(
  opciones: OpcionVariante[],
  prevVariantes: VarianteFormItem[],
  prevOpciones: OpcionVariante[]
): VarianteFormItem[] {
  const activas = opciones.filter((o) => o.nombre.trim() && o.valores.length > 0)
  if (activas.length === 0) return []

  const combos = generarCombinaciones(activas)

  // Mapear variantes previas por clave canónica de las NUEVAS opciones (si venían con atributos)
  const prevPorClave = new Map<string, VarianteFormItem>()
  const prevPorOrdenClave = new Map<string, VarianteFormItem>()

  for (const v of prevVariantes) {
    if (v.atributos) {
      prevPorClave.set(claveAtributos(activas, v.atributos), v)
      prevPorOrdenClave.set(claveAtributos(prevOpciones, v.atributos), v)
    }
  }

  return combos.map((atributos, idx) => {
    const key = claveAtributos(activas, atributos)
    const existente = prevPorClave.get(key)
    const nombre = nombreDesdeAtributos(activas, atributos)

    if (existente) {
      return {
        ...existente,
        nombre,
        atributos,
        orden: idx,
      }
    }

    // Si se agregó un eje nuevo, intentar heredar imagenId de una variante previa cuyos atributos coincidan
    const previaConFoto = prevVariantes.find(
      (v) =>
        v.imagenId &&
        v.atributos &&
        Object.keys(v.atributos).length > 0 &&
        Object.entries(v.atributos).every(([k, val]) => atributos[k] === val)
    )

    return {
      nombre,
      precio: null,
      stock: 0,
      orden: idx,
      atributos,
      imagenId: previaConFoto?.imagenId ?? null,
    }
  })
}

export function VariantesSection({
  opciones,
  variantes,
  imagenes,
  isEditing,
  onChange,
}: Props) {
  // Inputs temporales para agregar un nuevo valor en cada opción (por índice)
  const [nuevosValores, setNuevosValores] = useState<
    Record<number, { valor: string; hex: string }>
  >({})
  const [pickerAbierto, setPickerAbierto] = useState<number | null>(null)
  const pickerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (pickerAbierto === null) return
    function onClickFuera(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerAbierto(null)
      }
    }
    document.addEventListener('mousedown', onClickFuera)
    return () => document.removeEventListener('mousedown', onClickFuera)
  }, [pickerAbierto])

  const modoOpciones = opciones.length > 0
  const opcionesActivas = opciones.filter((o) => o.nombre.trim() && o.valores.length > 0)
  const totalCombinacionesPosibles =
    opcionesActivas.length > 0 ? generarCombinaciones(opcionesActivas).length : 0
  const faltanCombinaciones =
    modoOpciones && totalCombinacionesPosibles > variantes.length

  const imagenesPorId = new Map(imagenes.map((img) => [img.id, img]))

  function agregarOpcion(nombre = '', tipo: TipoOpcionVariante = 'texto') {
    const nuevasOpciones: OpcionVariante[] = [
      ...opciones,
      { nombre, tipo, valores: [] },
    ]
    // No borramos variantes existentes hasta que la opción tenga al menos un valor
    onChange(nuevasOpciones, variantes)
  }

  function actualizarNombreOpcion(idx: number, nuevoNombre: string) {
    const anterior = opciones[idx].nombre
    const nuevasOpciones = opciones.map((op, i) =>
      i === idx ? { ...op, nombre: nuevoNombre } : op
    )

    // Migrar la clave en variantes existentes para no perder precio/stock/imagen
    const nuevasVariantes = variantes.map((v) => {
      if (!v.atributos || !anterior || !(anterior in v.atributos)) return v
      const { [anterior]: valorPrevio, ...resto } = v.atributos
      const attrs = nuevoNombre.trim()
        ? { ...resto, [nuevoNombre]: valorPrevio }
        : resto
      return {
        ...v,
        atributos: Object.keys(attrs).length > 0 ? attrs : null,
        nombre: nombreDesdeAtributos(nuevasOpciones, attrs),
      }
    })

    onChange(nuevasOpciones, nuevasVariantes)
  }

  function actualizarTipoOpcion(idx: number, nuevoTipo: TipoOpcionVariante) {
    const nuevasOpciones = opciones.map((op, i) => {
      if (i !== idx) return op
      return {
        ...op,
        tipo: nuevoTipo,
        valores: op.valores.map((val) => ({
          valor: val.valor,
          ...(nuevoTipo === 'color' ? { hex: val.hex ?? '#000000' } : {}),
        })),
      }
    })
    onChange(nuevasOpciones, variantes)
  }

  function eliminarOpcion(idx: number) {
    const nuevasOpciones = opciones.filter((_, i) => i !== idx)
    setNuevosValores((prev) => {
      const next: Record<number, { valor: string; hex: string }> = {}
      Object.entries(prev).forEach(([k, val]) => {
        const n = Number(k)
        if (n < idx) next[n] = val
        else if (n > idx) next[n - 1] = val
      })
      return next
    })

    const activas = nuevasOpciones.filter((o) => o.nombre.trim() && o.valores.length > 0)
    if (activas.length === 0) {
      onChange(nuevasOpciones, [])
    } else {
      const nuevasVariantes = sincronizarVariantesConOpciones(
        nuevasOpciones,
        variantes,
        opciones
      )
      onChange(nuevasOpciones, nuevasVariantes)
    }
  }

  function agregarValor(idx: number) {
    const op = opciones[idx]
    const draft = nuevosValores[idx] ?? { valor: '', hex: '#000000' }
    const limpio = draft.valor.trim()
    if (!limpio) return

    if (!op.nombre.trim()) {
      // Si no puso nombre todavía, asignar uno por defecto para no perder el valor
      const defaultName = op.tipo === 'color' ? 'Color' : `Opción ${idx + 1}`
      const nuevasOpciones = opciones.map((o, i) =>
        i === idx
          ? {
              ...o,
              nombre: defaultName,
              valores: [
                ...o.valores,
                o.tipo === 'color' ? { valor: limpio, hex: draft.hex } : { valor: limpio },
              ],
            }
          : o
      )
      setNuevosValores((prev) => ({ ...prev, [idx]: { valor: '', hex: draft.hex } }))
      onChange(
        nuevasOpciones,
        sincronizarVariantesConOpciones(nuevasOpciones, variantes, opciones)
      )
      return
    }

    const existe = op.valores.some(
      (v) => v.valor.toLowerCase() === limpio.toLowerCase()
    )
    if (existe) {
      setNuevosValores((prev) => ({ ...prev, [idx]: { valor: '', hex: draft.hex } }))
      return
    }

    const nuevasOpciones = opciones.map((o, i) =>
      i === idx
        ? {
            ...o,
            valores: [
              ...o.valores,
              o.tipo === 'color' ? { valor: limpio, hex: draft.hex } : { valor: limpio },
            ],
          }
        : o
    )
    setNuevosValores((prev) => ({ ...prev, [idx]: { valor: '', hex: draft.hex } }))
    onChange(
      nuevasOpciones,
      sincronizarVariantesConOpciones(nuevasOpciones, variantes, opciones)
    )
  }

  function eliminarValor(opIdx: number, valIdx: number) {
    const op = opciones[opIdx]
    const valorEliminado = op.valores[valIdx]?.valor
    const nuevasOpciones = opciones.map((o, i) =>
      i === opIdx ? { ...o, valores: o.valores.filter((_, j) => j !== valIdx) } : o
    )

    // Conservar variantes que NO usaban ese valor (mantiene intacto si se habían borrado combinaciones a mano)
    const filtradas = variantes.filter((v) => {
      if (!v.atributos || !valorEliminado) return true
      return v.atributos[op.nombre] !== valorEliminado
    })

    const activas = nuevasOpciones.filter((o) => o.nombre.trim() && o.valores.length > 0)
    if (activas.length === 0) {
      onChange(nuevasOpciones, [])
    } else if (filtradas.length > 0) {
      const reordenadas = filtradas.map((v, i) => {
        const attrs = v.atributos ?? {}
        return {
          ...v,
          nombre: nombreDesdeAtributos(activas, attrs),
          orden: i,
        }
      })
      onChange(nuevasOpciones, reordenadas)
    } else {
      onChange(
        nuevasOpciones,
        sincronizarVariantesConOpciones(nuevasOpciones, variantes, opciones)
      )
    }
  }

  function actualizarHexValor(opIdx: number, valIdx: number, hex: string) {
    const nuevasOpciones = opciones.map((o, i) =>
      i === opIdx
        ? {
            ...o,
            valores: o.valores.map((val, j) =>
              j === valIdx ? { ...val, hex: hex.toUpperCase() } : val
            ),
          }
        : o
    )
    onChange(nuevasOpciones, variantes)
  }

  function restablecerCombinaciones() {
    onChange(
      opciones,
      sincronizarVariantesConOpciones(opciones, variantes, opciones)
    )
  }

  // Operaciones sobre variantes (tanto estructuradas como legacy planas)
  function agregarVariantePlana() {
    onChange(opciones, [
      ...variantes,
      {
        nombre: '',
        precio: null,
        stock: 0,
        orden: variantes.length,
        atributos: null,
        imagenId: null,
      },
    ])
  }

  function actualizarVariante<K extends keyof VarianteFormItem>(
    idx: number,
    field: K,
    value: VarianteFormItem[K]
  ) {
    const nuevas = variantes.map((v, i) => (i === idx ? { ...v, [field]: value } : v))
    onChange(opciones, nuevas)
  }

  function aplicarImagenPorAtributo(
    opcionNombre: string,
    valor: string,
    imagenId: string | null
  ) {
    const nuevas = variantes.map((v) =>
      v.atributos && v.atributos[opcionNombre] === valor ? { ...v, imagenId } : v
    )
    onChange(opciones, nuevas)
    setPickerAbierto(null)
  }

  function eliminarVariante(idx: number) {
    if (pickerAbierto === idx) setPickerAbierto(null)
    const nuevas = variantes
      .filter((_, i) => i !== idx)
      .map((v, i) => ({ ...v, orden: i }))
    onChange(opciones, nuevas)
  }

  function moverVariante(idx: number, direccion: -1 | 1) {
    const destino = idx + direccion
    if (destino < 0 || destino >= variantes.length) return
    const copia = [...variantes]
    const [item] = copia.splice(idx, 1)
    copia.splice(destino, 0, item)
    onChange(
      opciones,
      copia.map((v, i) => ({ ...v, orden: i }))
    )
  }

  const sugerenciasDisponibles = SUGERENCIAS_OPCION.filter(
    (s) => !opciones.some((o) => o.nombre.trim().toLowerCase() === s.nombre.toLowerCase())
  )

  return (
    <div className="border border-primary/20 p-4 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-heading font-bold text-sm uppercase tracking-wider">
            Variantes {variantes.length > 0 && `(${variantes.length})`}
          </h3>
          <p className="font-mono text-[11px] text-muted mt-0.5">
            Combiná opciones como Color, Tamaño, Largo o Switch. Cada variante puede tener su precio, stock e imagen.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {!modoOpciones && (
            <button
              type="button"
              onClick={agregarVariantePlana}
              className="font-mono text-xs text-muted hover:text-primary"
            >
              + Variante simple
            </button>
          )}
          <button
            type="button"
            onClick={() => agregarOpcion('', 'texto')}
            className="font-mono text-xs text-primary hover:underline whitespace-nowrap"
          >
            + Agregar opción
          </button>
        </div>
      </div>

      {/* Sugerencias rápidas cuando aún no hay opciones */}
      {opciones.length === 0 && variantes.length === 0 && (
        <div className="space-y-2">
          <p className="font-mono text-xs text-muted">
            Sin variantes. Se usa el precio y stock base del producto.
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted mr-1">
              Atajos:
            </span>
            {SUGERENCIAS_OPCION.map((s) => (
              <button
                key={s.nombre}
                type="button"
                onClick={() => agregarOpcion(s.nombre, s.tipo)}
                className="inline-flex items-center gap-1 border border-primary/25 bg-background px-2 py-0.5 font-mono text-[11px] text-text hover:border-primary hover:text-primary transition-colors"
              >
                <Plus size={10} />
                {s.nombre}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Aviso si tenía variantes planas viejas y agrega opciones */}
      {opciones.length === 0 && variantes.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-primary/5 border border-primary/15 px-3 py-2">
          <p className="font-mono text-[11px] text-muted">
            Este producto usa variantes simples. Podés seguir editándolas así o agregar opciones (ej: Color, Largo).
          </p>
          <div className="flex flex-wrap gap-1.5">
            {sugerenciasDisponibles.slice(0, 3).map((s) => (
              <button
                key={s.nombre}
                type="button"
                onClick={() => agregarOpcion(s.nombre, s.tipo)}
                className="inline-flex items-center gap-1 border border-primary/30 bg-white px-2 py-0.5 font-mono text-[10px] text-primary hover:bg-primary hover:text-white transition-colors"
              >
                <Plus size={10} />
                {s.nombre}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Paso 1: Opciones / Ejes */}
      {opciones.length > 0 && (
        <div className="space-y-3">
          {opciones.map((op, opIdx) => {
            const draft = nuevosValores[opIdx] ?? { valor: '', hex: '#000000' }
            return (
              <div
                key={opIdx}
                className="border border-primary/15 bg-surface/30 p-3 space-y-3"
              >
                <div className="grid grid-cols-[1fr_120px_auto] gap-2 items-end">
                  <div>
                    <label className="block font-mono text-[10px] text-muted uppercase tracking-wider mb-1">
                      Opción {opIdx + 1}
                    </label>
                    <input
                      type="text"
                      value={op.nombre}
                      onChange={(e) => actualizarNombreOpcion(opIdx, e.target.value)}
                      className="w-full bg-background border border-primary/30 px-2.5 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
                      placeholder="Ej: Color, Tamaño, Largo, Switch"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] text-muted uppercase tracking-wider mb-1">
                      Tipo
                    </label>
                    <select
                      value={op.tipo}
                      onChange={(e) =>
                        actualizarTipoOpcion(
                          opIdx,
                          e.target.value === 'color' ? 'color' : 'texto'
                        )
                      }
                      className="w-full bg-background border border-primary/30 px-2 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
                    >
                      <option value="texto">Texto</option>
                      <option value="color">Color</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => eliminarOpcion(opIdx)}
                    className="text-red-400 hover:text-red-600 pb-2"
                    title="Eliminar opción"
                    aria-label="Eliminar opción"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Chips de valores */}
                {op.valores.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {op.valores.map((val, valIdx) => (
                      <span
                        key={`${val.valor}-${valIdx}`}
                        className="inline-flex items-center gap-1.5 border border-primary/25 bg-white pl-2 pr-1.5 py-1 font-mono text-xs"
                      >
                        {op.tipo === 'color' && (
                          <label
                            className={`relative h-3.5 w-3.5 rounded-full cursor-pointer shrink-0 border ${
                              esColorClaro(val.hex ?? '#000000')
                                ? 'border-zinc-400'
                                : 'border-black/15'
                            }`}
                            style={{ backgroundColor: val.hex ?? '#000000' }}
                            title="Cambiar color"
                          >
                            <input
                              type="color"
                              value={val.hex ?? '#000000'}
                              onChange={(e) =>
                                actualizarHexValor(opIdx, valIdx, e.target.value)
                              }
                              className="sr-only"
                              aria-label={`Color de ${val.valor}`}
                            />
                          </label>
                        )}
                        <span>{val.valor}</span>
                        <button
                          type="button"
                          onClick={() => eliminarValor(opIdx, valIdx)}
                          className="text-muted hover:text-red-500 transition-colors"
                          aria-label={`Quitar ${val.valor}`}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Input para agregar un nuevo valor */}
                <div className="flex items-center gap-2">
                  {op.tipo === 'color' && (
                    <label
                      className={`h-8 w-8 shrink-0 border cursor-pointer flex items-center justify-center bg-white ${
                        esColorClaro(draft.hex) ? 'border-zinc-400' : 'border-primary/30'
                      }`}
                      style={{ backgroundColor: draft.hex }}
                      title={`Color: ${draft.hex}`}
                    >
                      <input
                        type="color"
                        value={draft.hex}
                        onChange={(e) =>
                          setNuevosValores((prev) => ({
                            ...prev,
                            [opIdx]: { ...draft, hex: e.target.value.toUpperCase() },
                          }))
                        }
                        className="sr-only"
                        aria-label="Elegir color"
                      />
                    </label>
                  )}
                  <input
                    type="text"
                    value={draft.valor}
                    onChange={(e) =>
                      setNuevosValores((prev) => ({
                        ...prev,
                        [opIdx]: { ...draft, valor: e.target.value },
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        e.stopPropagation()
                        agregarValor(opIdx)
                      }
                    }}
                    className="flex-1 bg-background border border-primary/30 px-2.5 py-1.5 font-mono text-xs focus:outline-none focus:border-primary"
                    placeholder={
                      op.tipo === 'color'
                        ? 'Ej: Negro, Blanco, Violeta (Enter para agregar)'
                        : 'Ej: 5m, 10m, XL, Switch Rojo (Enter para agregar)'
                    }
                  />
                  <button
                    type="button"
                    onClick={() => agregarValor(opIdx)}
                    className="border border-primary/40 bg-white px-3 py-1.5 font-mono text-xs text-primary hover:bg-primary hover:text-white transition-colors whitespace-nowrap"
                  >
                    + Valor
                  </button>
                </div>
              </div>
            )
          })}

          {sugerenciasDisponibles.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted mr-1">
                Sumar otra:
              </span>
              {sugerenciasDisponibles.slice(0, 4).map((s) => (
                <button
                  key={s.nombre}
                  type="button"
                  onClick={() => agregarOpcion(s.nombre, s.tipo)}
                  className="inline-flex items-center gap-1 border border-primary/20 bg-background px-2 py-0.5 font-mono text-[10px] text-muted hover:border-primary hover:text-primary transition-colors"
                >
                  <Plus size={10} />
                  {s.nombre}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Paso 2: Tabla de combinaciones / variantes */}
      {variantes.length > 0 && (
        <div className="space-y-2 pt-2 border-t border-primary/15">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Combinaciones ({variantes.length})
              {!isEditing && (
                <span className="normal-case tracking-normal ml-2 text-[10px]">
                  · Podés vincular fotos una vez creado el producto
                </span>
              )}
            </p>
            {faltanCombinaciones && (
              <button
                type="button"
                onClick={restablecerCombinaciones}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-primary hover:underline"
              >
                <RotateCcw size={11} />
                Restablecer ({totalCombinacionesPosibles - variantes.length} quitadas)
              </button>
            )}
          </div>

          <div className="space-y-2">
            {variantes.map((v, i) => {
              const imagenSeleccionada = v.imagenId
                ? imagenesPorId.get(v.imagenId)
                : undefined
              const esEstructurada = modoOpciones && v.atributos !== null
              const pickerEstaAbierto = pickerAbierto === i

              // Atributos que se repiten en más de una variante (para "Aplicar a todos Negro")
              const atributosCompartidos =
                v.atributos && imagenes.length > 0
                  ? Object.entries(v.atributos).filter(([opNombre, val]) => {
                      const cant = variantes.filter(
                        (other) => other.atributos?.[opNombre] === val
                      ).length
                      return cant > 1
                    })
                  : []

              return (
                <div
                  key={v.id ?? `new-${i}-${v.nombre}`}
                  className="grid grid-cols-[auto_auto_1fr_92px_68px_auto] gap-2 items-center border border-primary/10 bg-background p-2"
                >
                  {/* Orden ↑ ↓ */}
                  <div className="flex flex-col">
                    <button
                      type="button"
                      onClick={() => moverVariante(i, -1)}
                      disabled={i === 0}
                      className="text-muted hover:text-primary disabled:opacity-25 p-0.5"
                      title="Subir"
                      aria-label="Subir variante"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moverVariante(i, 1)}
                      disabled={i === variantes.length - 1}
                      className="text-muted hover:text-primary disabled:opacity-25 p-0.5"
                      title="Bajar"
                      aria-label="Bajar variante"
                    >
                      <ArrowDown size={12} />
                    </button>
                  </div>

                  {/* Miniatura / Selector de imagen */}
                  <div
                    className="relative"
                    ref={pickerEstaAbierto ? pickerRef : undefined}
                  >
                    <button
                      type="button"
                      disabled={imagenes.length === 0}
                      onClick={() =>
                        setPickerAbierto(pickerEstaAbierto ? null : i)
                      }
                      title={
                        imagenes.length === 0
                          ? isEditing
                            ? 'Subí imágenes arriba para vincular'
                            : 'Disponible al editar el producto'
                          : imagenSeleccionada
                            ? 'Cambiar imagen vinculada'
                            : 'Vincular imagen'
                      }
                      className={`h-10 w-10 border flex items-center justify-center bg-white overflow-hidden transition-colors ${
                        imagenes.length === 0
                          ? 'border-primary/15 text-muted/40 cursor-not-allowed'
                          : imagenSeleccionada
                            ? 'border-primary hover:opacity-90'
                            : 'border-dashed border-primary/40 text-muted hover:border-primary hover:text-primary'
                      }`}
                    >
                      {imagenSeleccionada ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imagenSeleccionada.url}
                          alt={v.nombre}
                          className="h-full w-full object-contain p-0.5"
                        />
                      ) : (
                        <ImageIcon size={15} />
                      )}
                    </button>

                    {pickerEstaAbierto && imagenes.length > 0 && (
                      <div className="absolute left-0 top-11 z-30 w-64 border border-primary/30 bg-white p-2.5 shadow-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
                            Foto para {v.nombre || 'variante'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setPickerAbierto(null)}
                            className="text-muted hover:text-text"
                            aria-label="Cerrar selector"
                          >
                            <X size={12} />
                          </button>
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              actualizarVariante(i, 'imagenId', null)
                              setPickerAbierto(null)
                            }}
                            className={`aspect-square border flex items-center justify-center font-mono text-[9px] text-center leading-tight px-0.5 transition-colors ${
                              !v.imagenId
                                ? 'border-primary bg-primary/5 text-primary'
                                : 'border-primary/20 text-muted hover:border-primary'
                            }`}
                          >
                            Sin foto
                          </button>
                          {imagenes.map((img) => {
                            const activa = v.imagenId === img.id
                            return (
                              <button
                                key={img.id}
                                type="button"
                                onClick={() => {
                                  actualizarVariante(i, 'imagenId', img.id)
                                  setPickerAbierto(null)
                                }}
                                className={`aspect-square border bg-white p-0.5 overflow-hidden transition-colors ${
                                  activa
                                    ? 'border-primary ring-1 ring-primary'
                                    : 'border-primary/15 hover:border-primary'
                                }`}
                                title={`Imagen ${img.orden + 1}`}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={img.url}
                                  alt={`Imagen ${img.orden + 1}`}
                                  className="h-full w-full object-contain"
                                />
                              </button>
                            )
                          })}
                        </div>

                        {/* Atajo: copiar la foto elegida a otras variantes que comparten Color/etc. */}
                        {v.imagenId && atributosCompartidos.length > 0 && (
                          <div className="pt-1.5 border-t border-primary/15 space-y-1">
                            {atributosCompartidos.map(([opNombre, val]) => (
                              <button
                                key={`${opNombre}-${val}`}
                                type="button"
                                onClick={() =>
                                  aplicarImagenPorAtributo(opNombre, val, v.imagenId)
                                }
                                className="w-full text-left font-mono text-[10px] text-primary hover:underline"
                              >
                                Aplicar esta foto a todos {opNombre}: {val}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Nombre / combinación */}
                  <div className="min-w-0">
                    {esEstructurada ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {opciones
                          .filter((o) => o.nombre.trim() && v.atributos?.[o.nombre])
                          .map((op) => {
                            const val = v.atributos![op.nombre]
                            const hex =
                              op.tipo === 'color'
                                ? buscarHexOpcion(opciones, op.nombre, val)
                                : undefined
                            return (
                              <span
                                key={op.nombre}
                                className="inline-flex items-center gap-1.5 font-mono text-xs bg-surface/60 border border-primary/15 px-2 py-0.5"
                              >
                                {hex && (
                                  <span
                                    className={`h-2.5 w-2.5 rounded-full shrink-0 border ${
                                      esColorClaro(hex)
                                        ? 'border-zinc-400'
                                        : 'border-black/15'
                                    }`}
                                    style={{ backgroundColor: hex }}
                                  />
                                )}
                                <span className="text-muted text-[10px] hidden sm:inline">
                                  {op.nombre}:
                                </span>
                                <span className="font-medium text-text">{val}</span>
                              </span>
                            )
                          })}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={v.nombre}
                        onChange={(e) =>
                          actualizarVariante(i, 'nombre', e.target.value)
                        }
                        required
                        className="w-full bg-white border border-primary/30 px-2 py-1.5 font-mono text-sm focus:outline-none focus:border-primary"
                        placeholder="Ej: Switch Rojo"
                      />
                    )}
                  </div>

                  {/* Precio */}
                  <div>
                    <label className="block font-mono text-[9px] text-muted uppercase leading-none mb-1">
                      Precio
                    </label>
                    <input
                      type="number"
                      value={v.precio ?? ''}
                      onChange={(e) =>
                        actualizarVariante(
                          i,
                          'precio',
                          e.target.value ? parseInt(e.target.value, 10) : null
                        )
                      }
                      min={1}
                      className="w-full bg-white border border-primary/30 px-2 py-1 font-mono text-xs focus:outline-none focus:border-primary"
                      placeholder="Base"
                    />
                  </div>

                  {/* Stock */}
                  <div>
                    <label className="block font-mono text-[9px] text-muted uppercase leading-none mb-1">
                      Stock
                    </label>
                    <input
                      type="number"
                      value={v.stock}
                      onChange={(e) =>
                        actualizarVariante(
                          i,
                          'stock',
                          Math.max(0, parseInt(e.target.value, 10) || 0)
                        )
                      }
                      min={0}
                      className="w-full bg-white border border-primary/30 px-2 py-1 font-mono text-xs focus:outline-none focus:border-primary"
                    />
                  </div>

                  {/* Eliminar */}
                  <button
                    type="button"
                    onClick={() => eliminarVariante(i)}
                    className="text-red-400 hover:text-red-600 p-1"
                    title="Eliminar variante"
                    aria-label="Eliminar variante"
                  >
                    <X size={15} />
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
