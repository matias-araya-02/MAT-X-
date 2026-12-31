import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ProductCard } from '@/components/product/ProductCard'
import { ProductoDetalleInteractivo } from '@/components/product/ProductoDetalleInteractivo'
import { FavoritoButton } from '@/components/product/FavoritoButton'
import { SeccionDesplegable } from '@/components/product/SeccionDesplegable'
import {
  MAPA_ICONOS_BENEFICIO,
  beneficiosPorDefecto,
  parsearBeneficios,
} from '@/lib/beneficios'
import { CONDICION_META } from '@/lib/condicion'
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
    <h2 className="mb-6 flex items-center gap-2 text-xl font-bold uppercase leading-none sm:gap-3 sm:text-2xl">
      <span aria-hidden className="h-px w-5 shrink-0 bg-primary sm:w-8" />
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
      variantes: { orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] },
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

      <ProductoDetalleInteractivo
        producto={producto}
        descuentoTransferencia={descuentoTransferencia}
        headerSlot={
          <div className="flex flex-col items-start gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="card-label w-fit !px-2.5 !py-1 !text-[11px] leading-none">
                {producto.categoria.nombre}
              </span>
              {producto.condicion !== 'NUEVO' && (
                <span
                  className={`px-2.5 py-1 font-mono text-[11px] font-bold uppercase leading-none tracking-wider ${CONDICION_META[producto.condicion].badgeClass}`}
                >
                  {CONDICION_META[producto.condicion].etiquetaCorta}
                </span>
              )}
            </div>

            <div className="flex flex-col items-start gap-2">
              {producto.marca && (
                <Link
                  href={`/productos?marca=${producto.marca.slug}`}
                  className="w-fit text-sm font-bold uppercase leading-none tracking-wider text-primary hover:underline md:text-base"
                >
                  {producto.marca.nombre}
                </Link>
              )}

              <h1 className="text-2xl font-bold uppercase leading-none sm:text-3xl md:text-4xl">
                {producto.nombre}
              </h1>

              {producto.sku && (
                <p className="font-mono text-xs text-muted leading-none">SKU: {producto.sku}</p>
              )}
            </div>
          </div>
        }
        accionExtra={
          <FavoritoButton
            productoId={producto.id}
            nombre={producto.nombre}
            variante="detalle"
          />
        }
        beneficiosSlot={
          producto.condicion !== 'NUEVO' || beneficios.length > 0 ? (
            <div className="space-y-3">
              {producto.condicion !== 'NUEVO' && (
                <div className={`border p-4 ${CONDICION_META[producto.condicion].panelClass}`}>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider">
                    {CONDICION_META[producto.condicion].tituloPanel}
                  </p>
                  {producto.detalleEstado && (
                    <p className="mt-1.5 text-[13px] leading-relaxed opacity-90">
                      {producto.detalleEstado}
                    </p>
                  )}
                </div>
              )}

              {beneficios.length > 0 && (
                <div className="space-y-3 border border-primary/20 p-4">
                  {beneficios.map((b, i) => {
                    const Icono = MAPA_ICONOS_BENEFICIO[b.icono]
                    return (
                      <p key={i} className="flex items-center gap-2.5 text-[13px] font-medium text-text/80">
                        <Icono size={16} strokeWidth={2} className="text-primary flex-shrink-0" />
                        {b.texto}
                      </p>
                    )
                  })}
                </div>
              )}
            </div>
          ) : undefined
        }
      />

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
          <section className="mt-12 border-t border-primary/20 md:mt-16">
            {producto.descripcion && (
              <SeccionDesplegable titulo="Descripción">
                <div className="border border-primary/20 bg-white p-4 sm:p-6 space-y-4 font-sans text-sm sm:text-[15px] text-text/85 leading-relaxed">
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
              </SeccionDesplegable>
            )}

            {grupos.length > 0 && (
              <SeccionDesplegable titulo="Especificaciones">
                <div className="border border-primary/20 bg-white divide-y divide-primary/15">
                  {grupos.map(([titulo, items], gi) => {
                    const ultimaFilaDesde =
                      items.length % 2 === 0 ? items.length - 2 : items.length - 1

                    return (
                      <div key={`${titulo}-${gi}`} className="p-4 sm:p-6">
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
                                className={`grid grid-cols-[130px_1fr] sm:grid-cols-[160px_1fr] items-baseline gap-4 border-primary/10 py-3 ${esUltimoItem ? 'border-b-0' : 'border-b'
                                  } ${esUltimaFilaDesktop ? 'md:border-b-0' : 'md:border-b'}`}
                              >
                                <dt className="font-mono text-xs uppercase tracking-wider text-muted">
                                  {spec.label}
                                </dt>
                                <dd className="font-sans text-sm font-semibold text-text">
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
              </SeccionDesplegable>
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