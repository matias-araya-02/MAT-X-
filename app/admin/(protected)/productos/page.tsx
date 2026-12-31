import type { Metadata } from 'next'
import Link from 'next/link'
import { prisma } from '@/lib/prisma'
import { ProductosTable, type ProductoFila } from '@/components/admin/ProductosTable'

export const metadata: Metadata = { title: 'Productos | Admin MAT-X' }
export const dynamic = 'force-dynamic'

export default async function AdminProductosPage() {
  const productos = await prisma.producto.findMany({
    include: {
      categoria: { select: { nombre: true } },
      variantes: { select: { id: true, stock: true } },
      imagenes: { select: { url: true }, orderBy: { orden: 'asc' }, take: 1 },
    },
    orderBy: [{ orden: 'asc' }, { createdAt: 'desc' }],
  })

  const filas: ProductoFila[] = productos.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    sku: p.sku,
    categoriaNombre: p.categoria.nombre,
    precio: p.precio,
    descuento: p.descuento,
    stockTotal:
      p.variantes.length > 0
        ? p.variantes.reduce((acc, v) => acc + v.stock, 0)
        : p.stock,
    destacado: p.destacado,
    activo: p.activo,
    condicion: p.condicion,
    imagenUrl: p.imagenes[0]?.url ?? null,
  }))

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-heading text-3xl font-bold uppercase">Productos</h1>
        <Link href="/admin/productos/nuevo" className="btn-primary px-4 py-2 text-sm">
          + Nuevo Producto
        </Link>
      </div>

      <ProductosTable productosIniciales={filas} />
    </div>
  )
}
