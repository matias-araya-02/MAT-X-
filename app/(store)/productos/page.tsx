import type { Metadata } from 'next'
import Link from 'next/link'
import { ProductCard } from '@/components/product/ProductCard'
import { ProximoCard, type ProximoData } from '@/components/home/ProximoCard'
import { FiltrosSidebar } from '@/components/product/FiltrosSidebar'
import { OrdenSelect } from '@/components/product/OrdenSelect'
import { calcularPrecioFinal } from '@/lib/pricing'
import { generarLinkAvisoWhatsApp } from '@/lib/whatsapp'
import { prisma } from '@/lib/prisma'

export const metadata: Metadata = {
  title: 'Productos',
  description: 'Explorá todo nuestro catálogo de periféricos gaming.',
}

async function getCategorias() {
  return prisma.categoria.findMany({ orderBy: { orden: 'asc' } })
}

async function getMarcas() {
  return prisma.marca.findMany({ orderBy: { nombre: 'asc' } })
}

async function getProductos() {
  return prisma.producto.findMany({
    where: { activo: true },
    include: {
      categoria: { select: { nombre: true, slug: true } },
      marca: { select: { nombre: true, slug: true } },
      imagenes: { orderBy: { orden: 'asc' } },
      variantes: { select: { id: true, nombre: true, precio: true, stock: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
}

async function getConfig() {
  const config = await prisma.config.findUnique({ where: { id: 1 } })
  return config?.descuentoTransferencia ?? 0
}

async function getProximos() {
  return prisma.proximoIngreso.findMany({
    where: { activo: true },
    include: {
      categoria: { select: { nombre: true, slug: true } },
      marca: { select: { nombre: true, slug: true } },
    },
    orderBy: [{ orden: 'asc' }, { createdAt: 'desc' }],
  })
}

interface Props {
  searchParams: Promise<{
    categoria?: string
    marca?: string
    min?: string
    max?: string
    orden?: string
    q?: string
  }>
}

const toList = (v?: string) => (v ? v.split(',').filter(Boolean) : [])

const toInt = (v?: string) => {
  const n = parseInt(v ?? '', 10)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

const normalizarTexto = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

export default async function ProductosPage({ searchParams }: Props) {
  const sp = await searchParams
  const categoriasSel = toList(sp.categoria)
  const marcasSel = toList(sp.marca)
  const min = toInt(sp.min)
  const max = toInt(sp.max)
  const orden = sp.orden ?? 'recientes'
  const query = sp.q?.trim() ?? ''
  const terminosBusqueda = normalizarTexto(query).split(/\s+/).filter(Boolean)

  const [categorias, marcas, todos, proximosRaw, descuentoTransferencia] = await Promise.all([
    getCategorias(),
    getMarcas(),
    getProductos(),
    getProximos(),
    getConfig(),
  ])

  type CatalogItem =
    | {
        tipo: 'producto'
        id: string
        categoriaSlug: string | null
        marcaSlug: string | null
        precio: number | null
        producto: (typeof todos)[number]
      }
    | {
        tipo: 'proximo'
        id: string
        categoriaSlug: string | null
        marcaSlug: string | null
        precio: number | null
        proximo: ProximoData
      }

  const itemsCatalogo: CatalogItem[] = [
    ...todos.map((p) => ({
      tipo: 'producto' as const,
      id: p.id,
      categoriaSlug: p.categoria.slug,
      marcaSlug: p.marca?.slug ?? null,
      precio: calcularPrecioFinal(p.precio, p.descuento),
      producto: p,
    })),
    ...proximosRaw.map((it) => ({
      tipo: 'proximo' as const,
      id: it.id,
      categoriaSlug: it.categoria?.slug ?? null,
      marcaSlug: it.marca?.slug ?? null,
      precio: it.precioEstimado ?? null,
      proximo: {
        id: it.id,
        nombre: it.nombre,
        categoria: it.categoria?.nombre ?? null,
        marca: it.marca?.nombre ?? null,
        llegada: it.llegada,
        precioEstimado: it.precioEstimado,
        imagenUrl: it.imagenUrl,
      },
    })),
  ]

  // Opciones del panel (calculadas sobre todo el catálogo activo + próximos ingresos)
  const categoriasFacet = categorias.map((c) => ({
    nombre: c.nombre,
    slug: c.slug,
    count: itemsCatalogo.filter((item) => item.categoriaSlug === c.slug).length,
  }))

  // Solo se muestran las marcas que tienen al menos un producto o próximo ingreso activo
  const marcasFacet = marcas
    .map((m) => ({
      nombre: m.nombre,
      slug: m.slug,
      count: itemsCatalogo.filter((item) => item.marcaSlug === m.slug).length,
    }))
    .filter((m) => m.count > 0)

  const precios = itemsCatalogo
    .map((x) => x.precio)
    .filter((p): p is number => p !== null)
  const precioMin = precios.length ? Math.min(...precios) : 0
  const precioMax = precios.length ? Math.max(...precios) : 0

  // Filtrado
  const filtrados = itemsCatalogo.filter((item) => {
    if (categoriasSel.length && (!item.categoriaSlug || !categoriasSel.includes(item.categoriaSlug))) {
      return false
    }
    if (marcasSel.length && (!item.marcaSlug || !marcasSel.includes(item.marcaSlug))) {
      return false
    }
    if (min !== undefined && (item.precio === null || item.precio < min)) return false
    if (max !== undefined && (item.precio === null || item.precio > max)) return false
    if (terminosBusqueda.length) {
      const textoItem = normalizarTexto(
        item.tipo === 'producto'
          ? [
              item.producto.nombre,
              item.producto.marca?.nombre,
              item.producto.categoria.nombre,
              item.producto.descripcion,
              item.producto.sku,
            ]
              .filter(Boolean)
              .join(' ')
          : [item.proximo.nombre, item.proximo.marca, item.proximo.categoria]
              .filter(Boolean)
              .join(' ')
      )
      if (!terminosBusqueda.every((t) => textoItem.includes(t))) return false
    }
    return true
  })

  const paramsSinQ = new URLSearchParams()
  if (sp.categoria) paramsSinQ.set('categoria', sp.categoria)
  if (sp.marca) paramsSinQ.set('marca', sp.marca)
  if (sp.min) paramsSinQ.set('min', sp.min)
  if (sp.max) paramsSinQ.set('max', sp.max)
  if (sp.orden) paramsSinQ.set('orden', sp.orden)
  const hrefSinQ = paramsSinQ.toString() ? `/productos?${paramsSinQ.toString()}` : '/productos'

  // Orden (por defecto: productos recientes primero, luego próximos ingresos)
  if (orden === 'precio-asc') {
    filtrados.sort(
      (a, b) => (a.precio ?? Number.MAX_SAFE_INTEGER) - (b.precio ?? Number.MAX_SAFE_INTEGER)
    )
  }
  if (orden === 'precio-desc') {
    filtrados.sort((a, b) => (b.precio ?? -1) - (a.precio ?? -1))
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:py-12">
      <div className="flex flex-col gap-6 sm:gap-8 lg:flex-row lg:items-start">
        <FiltrosSidebar
          categorias={categoriasFacet}
          marcas={marcasFacet}
          precioMin={precioMin}
          precioMax={precioMax}
        />

        <div className="min-w-0 flex-1">
          {/* Contador + orden */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p className="order-1 font-mono text-xs uppercase tracking-wider text-muted">
              <span className="font-bold text-text">{filtrados.length}</span>{' '}
              producto{filtrados.length !== 1 ? 's' : ''}
            </p>
            {query && (
              <div className="order-3 w-full sm:order-2 sm:mr-auto sm:w-auto">
                <Link
                  href={hrefSinQ}
                  className="inline-flex items-center gap-2 border border-primary/40 bg-accent/30 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-primary transition-colors hover:bg-primary hover:text-white"
                  title="Quitar búsqueda"
                >
                  <span>Búsqueda: &ldquo;{query}&rdquo;</span>
                  <span aria-hidden="true">×</span>
                </Link>
              </div>
            )}
            <div className="order-2 sm:order-3">
              <OrdenSelect valor={orden} />
            </div>
          </div>

          {/* Grid */}
          {filtrados.length > 0 ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {filtrados.map((item) =>
                item.tipo === 'producto' ? (
                  <ProductCard
                    key={item.id}
                    producto={item.producto}
                    descuentoTransferencia={descuentoTransferencia}
                  />
                ) : (
                  <ProximoCard
                    key={item.id}
                    item={item.proximo}
                    href={generarLinkAvisoWhatsApp(item.proximo.nombre, item.proximo.marca)}
                  />
                )
              )}
            </div>
          ) : (
            <div className="py-20 text-center">
              <p className="font-mono text-muted">
                No hay productos que coincidan con los filtros.
              </p>
              <Link href="/productos" className="btn-primary mt-6 inline-block">
                Limpiar filtros
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
