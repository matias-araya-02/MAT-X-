'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Producto, Variante, Imagen, Categoria, Marca } from '@prisma/client'
import { Check, Minus, Plus, ShoppingCart } from 'lucide-react'
import { useCartStore } from '@/store/cart'
import { calcularPrecioFinal } from '@/lib/pricing'
import {
  type AtributosVariante,
  esColorClaro,
  normalizarHex,
  parsearAtributosVariante,
  parsearOpcionesVariante,
} from '@/lib/variantes'
import { Gallery } from './Gallery'

type ProductoDetalle = Producto & {
  categoria: Pick<Categoria, 'nombre' | 'slug'>
  marca: Pick<Marca, 'nombre' | 'slug'> | null
  imagenes: Imagen[]
  variantes: Variante[]
}

interface Props {
  producto: ProductoDetalle
  descuentoTransferencia: number
  headerSlot: React.ReactNode
  galeriaBadgeSlot?: React.ReactNode
  beneficiosSlot?: React.ReactNode
  accionExtra?: React.ReactNode
}

function atributosDeVariante(v: Variante): AtributosVariante | null {
  return parsearAtributosVariante(v.atributos)
}

function varianteCoincide(
  vAttrs: AtributosVariante | null,
  filtro: Record<string, string>
): boolean {
  if (!vAttrs) return false
  return Object.entries(filtro).every(([k, val]) => vAttrs[k] === val)
}

export function ProductoDetalleInteractivo({
  producto,
  descuentoTransferencia,
  headerSlot,
  galeriaBadgeSlot,
  beneficiosSlot,
  accionExtra,
}: Props) {
  const addItem = useCartStore((s) => s.addItem)

  const opciones = useMemo(
    () => parsearOpcionesVariante(producto.opcionesVariante),
    [producto.opcionesVariante]
  )

  const variantesConAttrs = useMemo(
    () =>
      producto.variantes.map((v) => ({
        variante: v,
        atributos: atributosDeVariante(v),
      })),
    [producto.variantes]
  )

  const tieneVariantes = producto.variantes.length > 0
  const usaOpciones =
    opciones.length > 0 && variantesConAttrs.some((x) => x.atributos !== null)

  // Selección por eje (para modo estructurado)
  const [seleccion, setSeleccion] = useState<Record<string, string>>(() => {
    if (usaOpciones && variantesConAttrs.length === 1 && variantesConAttrs[0].atributos) {
      return { ...variantesConAttrs[0].atributos }
    }
    return {}
  })

  // Selección plana (para productos legacy sin opcionesVariante)
  const [variantePlanaId, setVariantePlanaId] = useState<string | null>(() => {
    if (!usaOpciones && producto.variantes.length === 1) {
      return producto.variantes[0].id
    }
    return null
  })

  const [imagenTarget, setImagenTarget] = useState<{ id: string; seq: number } | null>(null)
  const [cantidad, setCantidad] = useState(1)
  const [limite, setLimite] = useState(false)
  const [agregado, setAgregado] = useState(false)
  const timerRef = useRef<number | null>(null)
  const seqRef = useRef(0)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  function moverGaleria(imagenId?: string | null) {
    if (!imagenId) return
    seqRef.current += 1
    setImagenTarget({ id: imagenId, seq: seqRef.current })
  }

  // Variante completa actualmente seleccionada
  const varianteSeleccionada: Variante | null = useMemo(() => {
    if (!tieneVariantes) return null

    if (usaOpciones) {
      const completas = opciones.every((op) => Boolean(seleccion[op.nombre]))
      if (!completas) return null
      const match = variantesConAttrs.find((x) =>
        varianteCoincide(x.atributos, seleccion)
      )
      return match?.variante ?? null
    }

    if (!variantePlanaId) return null
    return producto.variantes.find((v) => v.id === variantePlanaId) ?? null
  }, [
    tieneVariantes,
    usaOpciones,
    opciones,
    seleccion,
    variantesConAttrs,
    variantePlanaId,
    producto.variantes,
  ])

  const stockTotal = tieneVariantes
    ? producto.variantes.reduce((acc, v) => acc + v.stock, 0)
    : producto.stock

  // Precio mostrado arriba (se actualiza en vivo con la variante elegida)
  const { precioBaseMostrar, mostrarDesde } = useMemo(() => {
    if (varianteSeleccionada) {
      return {
        precioBaseMostrar: varianteSeleccionada.precio ?? producto.precio,
        mostrarDesde: false,
      }
    }
    if (tieneVariantes) {
      const precios = producto.variantes.map((v) => v.precio ?? producto.precio)
      const minPrecio = Math.min(...precios)
      const maxPrecio = Math.max(...precios)
      if (minPrecio !== maxPrecio) {
        return { precioBaseMostrar: minPrecio, mostrarDesde: true }
      }
      return { precioBaseMostrar: minPrecio, mostrarDesde: false }
    }
    return { precioBaseMostrar: producto.precio, mostrarDesde: false }
  }, [varianteSeleccionada, tieneVariantes, producto.variantes, producto.precio])

  const precioFinal = calcularPrecioFinal(precioBaseMostrar, producto.descuento)
  const tieneDescuento = producto.descuento && producto.descuento > 0
  const precioTransferencia =
    descuentoTransferencia > 0
      ? Math.round(precioFinal * (1 - descuentoTransferencia / 100))
      : null

  const stockMostrar = varianteSeleccionada ? varianteSeleccionada.stock : stockTotal
  const stockParaCompra = varianteSeleccionada
    ? varianteSeleccionada.stock
    : tieneVariantes
      ? 0
      : producto.stock

  const puedeAgregar =
    (!tieneVariantes || varianteSeleccionada !== null) && stockParaCompra > 0

  // Imagen para el carrito (prioriza la vinculada a la variante elegida)
  const imagenCarrito = useMemo(() => {
    if (varianteSeleccionada?.imagenId) {
      const img = producto.imagenes.find((i) => i.id === varianteSeleccionada.imagenId)
      if (img) return img.url
    }
    return producto.imagenes[0]?.url
  }, [varianteSeleccionada, producto.imagenes])

  function handleSeleccionarOpcion(opcionNombre: string, valor: string) {
    // Si vuelve a clickear algo ya seleccionado no deselecciona (evita saltos raros)
    const tentativa = { ...seleccion, [opcionNombre]: valor }

    // Verificar si alguna variante coincide con toda la selección tentativa
    let exacta = variantesConAttrs.find((x) =>
      varianteCoincide(x.atributos, tentativa)
    )

    let nuevaSeleccion = tentativa

    if (!exacta) {
      // Si la combinación no existe, ajustar el resto de los ejes a una variante válida con este valor
      const candidatas = variantesConAttrs.filter(
        (x) => x.atributos?.[opcionNombre] === valor
      )
      const preferida =
        candidatas.find((x) => x.variante.stock > 0) ?? candidatas[0]

      if (preferida?.atributos) {
        nuevaSeleccion = { ...preferida.atributos }
        exacta = preferida
      } else {
        // Solo dejar este eje elegido
        nuevaSeleccion = { [opcionNombre]: valor }
      }
    }

    setSeleccion(nuevaSeleccion)

    const varianteFinal = opciones.every((op) => Boolean(nuevaSeleccion[op.nombre]))
      ? exactMatchVariante(variantesConAttrs, nuevaSeleccion)
      : undefined

    if (varianteFinal) {
      setCantidad((c) => Math.max(1, Math.min(c, Math.max(1, varianteFinal.stock))))
      moverGaleria(varianteFinal.imagenId)
    } else {
      // Aunque todavía falten otros ejes por elegir, ya movemos la galería a la foto de ese color/valor
      const conFoto =
        variantesConAttrs.find(
          (x) =>
            varianteCoincide(x.atributos, nuevaSeleccion) &&
            x.variante.imagenId
        ) ??
        variantesConAttrs.find(
          (x) =>
            x.atributos?.[opcionNombre] === valor && x.variante.imagenId
        )
      moverGaleria(conFoto?.variante.imagenId)
    }
  }

  function handleSeleccionarPlana(v: Variante) {
    setVariantePlanaId(v.id)
    setCantidad((c) => Math.max(1, Math.min(c, Math.max(1, v.stock))))
    moverGaleria(v.imagenId)
  }

  function handleAgregar() {
    if (!puedeAgregar) return

    const varianteId = varianteSeleccionada?.id
    const enCarrito =
      useCartStore
        .getState()
        .items.find(
          (i) => i.productoId === producto.id && i.varianteId === varianteId
        )?.cantidad ?? 0

    if (enCarrito >= stockParaCompra) {
      setAgregado(false)
      setLimite(true)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setLimite(false), 1500)
      return
    }

    addItem({
      productoId: producto.id,
      varianteId,
      nombre: producto.nombre,
      marca: producto.marca?.nombre,
      variante: varianteSeleccionada?.nombre,
      precio: precioFinal,
      cantidad: Math.min(cantidad, stockParaCompra - enCarrito),
      stock: stockParaCompra,
      imagen: imagenCarrito,
    })
    setLimite(false)
    setAgregado(true)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setAgregado(false), 1500)
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2 md:gap-12">
      {/* Galería */}
      <Gallery
        imagenes={producto.imagenes}
        nombre={producto.nombre}
        imagenTarget={imagenTarget}
        badgeSlot={galeriaBadgeSlot}
      />

      {/* Info */}
      <div className="space-y-6">
        <div className="flex flex-col gap-5">
          {headerSlot}

          {/* Precio (dinámico según variante seleccionada) */}
          <div>
            <div className="flex flex-wrap items-baseline gap-3">
              {mostrarDesde && (
                <span className="font-mono text-xs uppercase tracking-wider text-muted">
                  Desde
                </span>
              )}
              <span className="font-sans text-3xl font-bold leading-none text-text md:text-4xl">
                ${precioFinal.toLocaleString('es-AR')}
              </span>
              {tieneDescuento && (
                <>
                  <span className="font-mono text-base text-muted line-through md:text-lg">
                    ${precioBaseMostrar.toLocaleString('es-AR')}
                  </span>
                  <span className="badge-discount">-{producto.descuento}%</span>
                </>
              )}
            </div>
            {precioTransferencia && (
              <p className="mt-3 flex w-fit max-w-full items-baseline gap-2 bg-green-50 px-2.5 py-1.5 text-sm font-medium leading-snug text-green-700 md:text-base">
                <span
                  className="font-bold leading-none text-primary"
                  aria-hidden="true"
                >
                  ↳
                </span>
                <span>
                  {mostrarDesde ? 'Desde ' : ''}$
                  {precioTransferencia.toLocaleString('es-AR')} con transferencia
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Stock (dinámico según variante seleccionada) */}
        <p className="flex items-center gap-2 text-sm font-medium">
          <span
            aria-hidden
            className={`h-2 w-2 shrink-0 ${stockMostrar > 0 ? 'bg-green-500' : 'bg-red-500'}`}
          />
          <span className={stockMostrar > 0 ? 'text-muted' : 'text-red-500'}>
            {stockMostrar === 0
              ? 'Sin stock'
              : stockMostrar === 1
                ? '¡Último disponible!'
                : 'En stock'}
          </span>
        </p>

        {/* Selectores de variante */}
        <div className="space-y-6">
          {tieneVariantes && usaOpciones && (
            <div className="space-y-4">
              {opciones.map((op) => {
                const valorActivo = seleccion[op.nombre]

                return (
                  <div key={op.nombre}>
                    <p className="font-mono text-xs text-muted uppercase tracking-wider mb-2">
                      {op.nombre}
                      {valorActivo && (
                        <span className="text-text font-semibold normal-case tracking-normal ml-2">
                          {valorActivo}
                        </span>
                      )}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {op.valores.map((valObj) => {
                        const val = valObj.valor
                        const estaSeleccionado = valorActivo === val

                        // Filtro con las otras opciones ya elegidas
                        const otroFiltro: Record<string, string> = {}
                        for (const [k, v] of Object.entries(seleccion)) {
                          if (k !== op.nombre && v) otroFiltro[k] = v
                        }

                        // ¿Existe con stock con el filtro actual?
                        const conStockConFiltro = variantesConAttrs.some(
                          (x) =>
                            x.atributos?.[op.nombre] === val &&
                            varianteCoincide(x.atributos, otroFiltro) &&
                            x.variante.stock > 0
                        )

                        // ¿Existe con stock en ALGUNA combinación?
                        const conStockEnAlguna = variantesConAttrs.some(
                          (x) =>
                            x.atributos?.[op.nombre] === val &&
                            x.variante.stock > 0
                        )

                        const sinStockTotal = !conStockEnAlguna
                        const noDisponibleConActual =
                          conStockEnAlguna && !conStockConFiltro

                        if (op.tipo === 'color') {
                          const hex = normalizarHex(valObj.hex) ?? '#000000'
                          const claro = esColorClaro(hex)
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => handleSeleccionarOpcion(op.nombre, val)}
                              disabled={sinStockTotal}
                              title={
                                sinStockTotal
                                  ? `${val} (sin stock)`
                                  : noDisponibleConActual
                                    ? `${val} (cambia combinación)`
                                    : val
                              }
                              aria-label={`${op.nombre}: ${val}${sinStockTotal ? ' (sin stock)' : ''}`}
                              aria-pressed={estaSeleccionado}
                              className={`relative h-9 w-9 transition-all flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed ${
                                estaSeleccionado
                                  ? 'ring-2 ring-primary ring-offset-2'
                                  : 'hover:ring-2 hover:ring-primary/40 hover:ring-offset-1'
                              }`}
                            >
                              <span
                                className={`h-full w-full border ${
                                  claro ? 'border-zinc-400' : 'border-black/15'
                                } ${noDisponibleConActual ? 'opacity-50' : ''}`}
                                style={{ backgroundColor: hex }}
                              />
                              {sinStockTotal && (
                                <span
                                  aria-hidden
                                  className="pointer-events-none absolute h-px w-10 -rotate-45 bg-red-500/80"
                                />
                              )}
                            </button>
                          )
                        }

                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => handleSeleccionarOpcion(op.nombre, val)}
                            disabled={sinStockTotal}
                            aria-pressed={estaSeleccionado}
                            className={`px-4 py-2 font-sans text-sm font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                              estaSeleccionado
                                ? 'bg-primary text-white border-primary'
                                : noDisponibleConActual
                                  ? 'border-dashed border-primary/30 text-muted hover:border-primary hover:text-text'
                                  : 'border-primary/40 text-text hover:border-primary'
                            }`}
                          >
                            {val}
                            {sinStockTotal && ' (sin stock)'}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Selector legacy para variantes simples sin opciones */}
          {tieneVariantes && !usaOpciones && (
            <div>
              <p className="font-mono text-xs text-muted uppercase tracking-wider mb-2">
                Variante
              </p>
              <div className="flex flex-wrap gap-2">
                {producto.variantes.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSeleccionarPlana(v)}
                    disabled={v.stock === 0}
                    className={`px-4 py-2 font-sans text-sm font-medium border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      varianteSeleccionada?.id === v.id
                        ? 'bg-primary text-white border-primary'
                        : 'border-primary/40 text-text hover:border-primary'
                    }`}
                  >
                    {v.nombre}
                    {v.stock === 0 && ' (sin stock)'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cantidad */}
          <div className="flex items-center gap-4">
            <p className="font-mono text-sm text-muted uppercase tracking-wider">
              Cantidad
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                aria-label="Disminuir cantidad"
                className="w-9 h-9 border border-primary/40 hover:border-primary flex items-center justify-center transition-colors"
              >
                <Minus size={16} strokeWidth={2} />
              </button>
              <span className="font-mono text-lg w-8 text-center">{cantidad}</span>
              <button
                type="button"
                onClick={() =>
                  setCantidad((c) => Math.min(Math.max(1, stockParaCompra), c + 1))
                }
                disabled={cantidad >= stockParaCompra}
                aria-label="Aumentar cantidad"
                className="w-9 h-9 border border-primary/40 hover:border-primary flex items-center justify-center transition-colors disabled:opacity-40"
              >
                <Plus size={16} strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* Botón agregar + acción extra (favoritos) */}
          <div className="flex items-stretch gap-3">
            <button
              type="button"
              onClick={handleAgregar}
              disabled={!puedeAgregar}
              className={
                agregado
                  ? 'flex-1 border border-primary bg-white text-primary font-heading font-bold uppercase tracking-wider px-6 py-3 transition-all duration-200 flex items-center justify-center gap-2'
                  : 'btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2'
              }
            >
              {agregado ? (
                <>
                  <Check size={18} strokeWidth={2.5} />
                  ¡Agregado al carrito!
                </>
              ) : (
                <>
                  <ShoppingCart size={18} strokeWidth={2} />
                  {!puedeAgregar
                    ? tieneVariantes && !varianteSeleccionada
                      ? 'Seleccioná las opciones'
                      : 'Sin stock'
                    : limite
                      ? 'Stock máximo'
                      : 'Agregar al carrito'}
                </>
              )}
            </button>
            {accionExtra}
          </div>

          {tieneVariantes && !varianteSeleccionada && (
            <p className="font-mono text-xs text-muted text-center">
              Seleccioná una opción para continuar
            </p>
          )}
        </div>

        {beneficiosSlot}
      </div>
    </div>
  )
}

function exactMatchVariante(
  variantesConAttrs: Array<{ variante: Variante; atributos: AtributosVariante | null }>,
  filtro: Record<string, string>
): Variante | undefined {
  return variantesConAttrs.find((x) => varianteCoincide(x.atributos, filtro))?.variante
}
