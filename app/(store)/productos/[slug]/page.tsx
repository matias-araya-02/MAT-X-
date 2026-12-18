import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { Gallery } from '@/components/product/Gallery'
import { ProductCard } from '@/components/product/ProductCard'
import { calcularPrecioFinal } from '@/lib/pricing'
import { AddToCartButton } from '@/components/product/AddToCartButton'
import { FavoritoButton } from '@/components/product/FavoritoButton'
import {
  MAPA_ICONOS_BENEFICIO,
  beneficiosPorDefecto,
  parsearBeneficios,
} from '@/lib/beneficios'
import {
  parsearBloquesDescripcion,
  parsearInlineNegrita,
  textoPlanoDescripcion,
} from '@/lib/descripcion'
import { ChevronRight } from 'lucide-react'

function renderInlineDescripcion(texto: string) {
  return parsearInlineNegrita(texto).map((seg, idx) =>
    seg.negrita ? (
      <strong key={idx} className="font-bold text-text">
        {seg.texto}
      </strong>
    ) : (
      <span key={idx}>{seg.texto}</span>
    )
  )
}

// Título de sección con la misma rayita que la home
function TituloSeccion({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-6 flex items-center gap-2 text-xl font-bold uppercase leading-none sm:gap-3 sm:text-2xl max-sm:gap-3 max-sm:text-2xl">
      <span aria-hidden className="h-px w-5 shrink-0 bg-primary sm:w-8 max-sm:w-6" />
      {children}
    </h2>
  )
}

interface Props {
  params: Promise<{ slug: string }>
}

async function getProducto(slug: string) {
  return prisma.producto.findUnique({
    where: { slug, activo: true },
    include: {
      categoria: { select: { nombre: true, slug: true } },
      marca: { select: { nombre: true, slug: true } },
      imagenes: { orderBy: { orden: 'asc' } },
      variantes: { orderBy: { nombre: 'asc' } },
    },
  })
}

async function getRelacionados(categoriaSlug: string, excludeId: string) {
  return prisma.producto.findMany({
    where: {
      activo: true,
      categoria: { slug: categoriaSlug },
      id: { not: excludeId },
    },
    include: {
      categoria: { select: { nombre: true, slug: true } },
      marca: { select: { nombre: true, slug: true } },
      imagenes: { orderBy: { orden: 'asc' } },
      variantes: { select: { id: true, nombre: true, precio: true, stock: true } },
    },
    take: 4,
  })
}

async function getConfig() {
  const config = await prisma.config.findUnique({ where: { id: 1 } })
  const descuentoTransferencia = config?.descuentoTransferencia ?? 0
  const beneficios =
    parsearBeneficios(config?.beneficiosProducto) ??
    beneficiosPorDefecto(descuentoTransferencia)
  return { descuentoTransferencia, beneficios }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const producto = await getProducto(slug)
  if (!producto) return { title: 'Producto no encontrado' }

  return {
    title: producto.nombre,
    description: producto.descripcion
      ? textoPlanoDescripcion(producto.descripcion)
      : `${producto.nombre} — MAT-X Periféricos Gaming`,
  }
}

export default async function ProductoDetallePage({ params }: Props) {
  const { slug } = await params
  const producto = await getProducto(slug)
  if (!producto) notFound()

  const [relacionados, { descuentoTransferencia, beneficios }] = await Promise.all([
    getRelacionados(producto.categoria.slug, producto.id),
    getConfig(),
  ])

  const precioFinal = calcularPrecioFinal(producto.precio, producto.descuento)
  const tieneDescuento = producto.descuento && producto.descuento > 0
  const tieneVariantes = producto.variantes.length > 0

  const stockTotal = tieneVariantes
    ? producto.variantes.reduce((acc, v) => acc + v.stock, 0)
    : producto.stock

  // Precio de transferencia
  const precioTransferencia = descuentoTransferencia > 0
    ? Math.round(precioFinal * (1 - descuentoTransferencia / 100))
    : null

  // Link del breadcrumb: categoría + marca (se codifica solo)
  const marcaHref = producto.marca
    ? `/productos?${new URLSearchParams({
      categoria: producto.categoria.slug,
      marca: producto.marca.slug,
    }).toString()}`
    : null

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:py-12">
      {/* Breadcrumb */}
      <nav className="font-mono text-xs text-muted mb-8 flex flex-wrap items-center gap-1.5">
        <Link href="/" className="hover:text-primary transition-colors">Inicio</Link>
        <ChevronRight size={12} />
        <Link href="/productos" className="hover:text-primary transition-colors">Productos</Link>
        <ChevronRight size={12} />
        <Link href={`/productos?categoria=${producto.categoria.slug}`} className="hover:text-primary transition-colors">
          {producto.categoria.nombre}
        </Link>
        {producto.marca && marcaHref && (
          <>
            <ChevronRight size={12} />
            <Link href={marcaHref} className="hover:text-primary transition-colors">
              {producto.marca.nombre}
            </Link>
          </>
        )}
        <ChevronRight size={12} />
        <span className="text-text">{producto.nombre}</span>
      </nav>

      <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2 md:gap-12">
        {/* Galería */}
        <Gallery imagenes={producto.imagenes} nombre={producto.nombre} />

        {/* Info */}
        <div className="space-y-6 max-sm:space-y-7">
          <div className="flex flex-col gap-5 max-sm:gap-6">
            {/* Categoría, marca, nombre y SKU */}
            <div className="flex flex-col items-start gap-3 max-sm:gap-3.5">
              <span className="card-label w-fit !px-2.5 !py-1 !text-[11px] leading-none max-sm:!text-xs">
                {producto.categoria.nombre}
              </span>

              <div className="flex flex-col items-start gap-2 max-sm:gap-2.5">
                {producto.marca && (
                  <Link
                    href={`/productos?marca=${producto.marca.slug}`}
                    className="w-fit text-sm font-bold uppercase leading-none tracking-wider text-primary hover:underline md:text-base max-sm:text-base"
                  >
                    {producto.marca.nombre}
                  </Link>
                )}

                <h1 className="text-2xl font-bold uppercase leading-none sm:text-3xl md:text-4xl max-sm:text-3xl max-sm:leading-tight">
                  {producto.nombre}
                </h1>

                {producto.sku && (
                  <p className="font-mono text-xs text-muted leading-none max-sm:text-[13px]">SKU: {producto.sku}</p>
                )}
              </div>
            </div>

            {/* Precio */}
            <div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-sans text-3xl font-bold leading-none text-text md:text-4xl max-sm:text-4xl">
                  ${precioFinal.toLocaleString('es-AR')}
                </span>
                {tieneDescuento && (
                  <>
                    <span className="font-mono text-base text-muted line-through md:text-lg max-sm:text-lg">
                      ${producto.precio.toLocaleString('es-AR')}
                    </span>
                    <span className="badge-discount">-{producto.descuento}%</span>
                  </>
                )}
              </div>
              {precioTransferencia && (
                <p className="mt-3 flex w-fit max-w-full items-baseline gap-2 bg-green-50 px-2.5 py-1.5 text-sm font-medium leading-snug text-green-700 md:text-base max-sm:mt-3.5 max-sm:px-3 max-sm:py-2 max-sm:text-base">
                  <span className="font-bold leading-none text-primary" aria-hidden="true">
                    ↳
                  </span>
                  <span>${precioTransferencia.toLocaleString('es-AR')} con transferencia</span>
                </p>
              )}
            </div>
          </div>

          {/* Stock */}
          <p className="flex items-center gap-2 text-sm font-medium max-sm:text-[15px]">
            <span
              aria-hidden
              className={`h-2 w-2 shrink-0 max-sm:h-2.5 max-sm:w-2.5 ${stockTotal > 0 ? 'bg-green-500' : 'bg-red-500'}`}
            />
            <span className={stockTotal > 0 ? 'text-muted' : 'text-red-500'}>
              {stockTotal === 0
                ? 'Sin stock'
                : stockTotal === 1
                  ? '¡Último disponible!'
                  : `En stock (${stockTotal} disponibles)`}
            </span>
          </p>

          {/* Selector variante + botón carrito + favoritos */}
          <AddToCartButton
            producto={producto}
            accionExtra={
              <FavoritoButton
                productoId={producto.id}
                nombre={producto.nombre}
                variante="detalle"
              />
            }
          />

          {/* Info envío / beneficios */}
          {beneficios.length > 0 && (
            <div className="space-y-3 border border-primary/20 p-4 max-sm:space-y-4 max-sm:p-5">
              {beneficios.map((b, i) => {
                const Icono = MAPA_ICONOS_BENEFICIO[b.icono]
                return (
                  <p key={i} className="flex items-center gap-2.5 text-[13px] font-medium text-text/80 max-sm:gap-3 max-sm:text-sm">
                    <Icono size={16} strokeWidth={2} className="text-primary flex-shrink-0 max-sm:h-[18px] max-sm:w-[18px]" />
                    {b.texto}
                  </p>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Descripción y Especificaciones (ancho completo) */}
      {(() => {
        const specs = Array.isArray(producto.especificaciones)
          ? (
            producto.especificaciones as Array<{
              grupo?: unknown
              label?: unknown
              value?: unknown
            }>
          ).filter(
            (s): s is { grupo?: string; label: string; value: string } =>
              typeof s?.label === 'string' &&
              s.label.trim().length > 0 &&
              typeof s?.value === 'string' &&
              s.value.trim().length > 0
          )
          : []

        if (!producto.descripcion && specs.length === 0) return null

        // Agrupar por sección preservando el orden de carga
        const gruposMap = new Map<string, Array<{ label: string; value: string }>>()
        for (const s of specs) {
          const titulo = typeof s.grupo === 'string' ? s.grupo.trim() : ''
          if (!gruposMap.has(titulo)) gruposMap.set(titulo, [])
          gruposMap.get(titulo)!.push({ label: s.label, value: s.value })
        }
        const grupos = Array.from(gruposMap.entries())

        return (
          <section className="mt-12 space-y-10 border-t border-primary/20 pt-8 md:mt-16 md:space-y-12 md:pt-12">
            {producto.descripcion && (
              <div>
                <TituloSeccion>Descripción</TituloSeccion>
                <div className="border border-primary/20 bg-white p-4 sm:p-6 space-y-4 font-sans text-sm sm:text-[15px] text-text/85 leading-relaxed max-sm:p-5 max-sm:text-[15px]">
                  {parsearBloquesDescripcion(producto.descripcion).map((bloque, bi) => {
                    if (bloque.tipo === 'lista-ul') {
                      return (
                        <ul
                          key={bi}
                          className="list-disc pl-5 space-y-2 marker:text-primary"
                        >
                          {bloque.items.map((item, ii) => (
                            <li key={ii}>{renderInlineDescripcion(item)}</li>
                          ))}
                        </ul>
                      )
                    }
                    if (bloque.tipo === 'lista-ol') {
                      return (
                        <ol
                          key={bi}
                          className="list-decimal pl-5 space-y-2 marker:text-primary marker:font-mono marker:font-bold"
                        >
                          {bloque.items.map((item, ii) => (
                            <li key={ii}>{renderInlineDescripcion(item)}</li>
                          ))}
                        </ol>
                      )
                    }
                    return (
                      <p key={bi}>
                        {bloque.lineas.map((linea, li) => (
                          <span key={li}>
                            {li > 0 && <br />}
                            {renderInlineDescripcion(linea)}
                          </span>
                        ))}
                      </p>
                    )
                  })}
                </div>
              </div>
            )}

            {grupos.length > 0 && (
              <div>
                <TituloSeccion>Especificaciones</TituloSeccion>
                <div className="border border-primary/20 bg-white divide-y divide-primary/15">
                  {grupos.map(([titulo, items], gi) => {
                    const ultimaFilaDesde =
                      items.length % 2 === 0 ? items.length - 2 : items.length - 1

                    return (
                      <div key={`${titulo}-${gi}`} className="p-4 sm:p-6 max-sm:p-5">
                        {titulo && (
                          <h3 className="mb-3 inline-block bg-primary/10 px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider text-primary">
                            {titulo}
                          </h3>
                        )}
                        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-12">
                          {items.map((spec, ii) => {
                            const esUltimaFilaDesktop = ii >= ultimaFilaDesde
                            const esUltimoItem = ii === items.length - 1

                            return (
                              <div
                                key={`${spec.label}-${ii}`}
                                className={`grid grid-cols-[130px_1fr] sm:grid-cols-[160px_1fr] items-baseline gap-4 border-primary/10 py-3 max-sm:py-3.5 ${esUltimoItem ? 'border-b-0' : 'border-b'
                                  } ${esUltimaFilaDesktop ? 'md:border-b-0' : 'md:border-b'}`}
                              >
                                <dt className="font-mono text-xs uppercase tracking-wider text-muted max-sm:text-[13px]">
                                  {spec.label}
                                </dt>
                                <dd className="font-sans text-sm font-semibold text-text max-sm:text-[15px]">
                                  {spec.value}
                                </dd>
                              </div>
                            )
                          })}
                        </dl>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </section>
        )
      })()}

      {/* Productos relacionados */}
      {relacionados.length > 0 && (
        <section className="mt-14 md:mt-20">
          <TituloSeccion>También te puede interesar</TituloSeccion>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {relacionados.map((p) => (
              <ProductCard
                key={p.id}
                producto={p}
                descuentoTransferencia={descuentoTransferencia}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}