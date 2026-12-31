import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { EditarProductoClient } from '@/components/admin/EditarProductoClient'
import { parsearAtributosVariante, parsearOpcionesVariante } from '@/lib/variantes'

export const metadata: Metadata = { title: 'Editar Producto | Admin MAT-X' }

interface Props {
  params: Promise<{ id: string }>
}

export default async function EditarProductoPage({ params }: Props) {
  const { id } = await params

  const [producto, categorias, marcas, config] = await Promise.all([
    prisma.producto.findUnique({
      where: { id },
      include: {
        variantes: { orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] },
        imagenes: { orderBy: { orden: 'asc' } },
      },
    }),
    prisma.categoria.findMany({
      orderBy: { orden: 'asc' },
      select: { id: true, nombre: true },
    }),
    prisma.marca.findMany({
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true },
    }),
    prisma.config.findUnique({
      where: { id: 1 },
      select: { descuentoTransferencia: true },
    }),
  ])

  if (!producto) notFound()

  const productoData = {
    id: producto.id,
    nombre: producto.nombre,
    slug: producto.slug,
    marcaId: producto.marcaId ?? '',
    sku: producto.sku ?? '',
    descripcion: producto.descripcion ?? '',
    especificaciones: Array.isArray(producto.especificaciones)
      ? (producto.especificaciones as Array<{ grupo?: string; label: string; value: string }>)
      : [],
    opcionesVariante: parsearOpcionesVariante(producto.opcionesVariante),
    precio: producto.precio,
    descuento: producto.descuento ?? 0,
    stock: producto.stock,
    activo: producto.activo,
    destacado: producto.destacado,
    condicion: producto.condicion,
    detalleEstado: producto.detalleEstado ?? '',
    categoriaId: producto.categoriaId,
    variantes: producto.variantes.map((v, idx) => ({
      id: v.id,
      nombre: v.nombre,
      precio: v.precio,
      stock: v.stock,
      orden: v.orden ?? idx,
      atributos: parsearAtributosVariante(v.atributos),
      imagenId: v.imagenId ?? null,
    })),
  }

  return (
    <div>
      <h1 className="font-heading text-3xl font-bold uppercase mb-6">
        Editar: {producto.nombre}
      </h1>

      <EditarProductoClient
        categorias={categorias}
        marcas={marcas}
        producto={productoData}
        descuentoTransferencia={config?.descuentoTransferencia ?? 0}
        imagenesIniciales={producto.imagenes.map((img) => ({
          id: img.id,
          url: img.url,
          publicId: img.publicId,
          alt: img.alt ?? '',
          orden: img.orden,
          escala: img.escala,
        }))}
      />
    </div>
  )
}
