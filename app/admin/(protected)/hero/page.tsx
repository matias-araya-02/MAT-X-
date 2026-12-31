import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { HeroSlidesForm } from '@/components/admin/HeroSlidesForm'

export const metadata: Metadata = { title: 'Hero | Admin MAT-X' }
export const dynamic = 'force-dynamic'

export default async function AdminHeroPage() {
  const slides = await prisma.heroSlide.findMany({
    orderBy: { orden: 'asc' },
    select: {
      productoId: true,
      activo: true,
      imagenUrl: true,
      imagenPublicId: true,
      imagenEscala: true,
      imagenEscalaMobile: true,
    },
  })

  // Productos activos, más los que ya están en algún slide (aunque se hayan desactivado)
  const productos = await prisma.producto.findMany({
    where: {
      OR: [{ activo: true }, { id: { in: slides.map((s) => s.productoId) } }],
    },
    select: {
      id: true,
      nombre: true,
      activo: true,
      marca: { select: { nombre: true } },
      imagenes: {
        orderBy: { orden: 'asc' },
        take: 1,
        select: { url: true, publicId: true, escala: true },
      },
    },
    orderBy: { nombre: 'asc' },
  })

  const imagenPorProducto = new Map(
    productos.map((p) => [p.id, p.imagenes[0] ?? null])
  )

  return (
    <div>
      <h1 className="font-heading text-3xl font-bold uppercase mb-2">Hero</h1>
      <p className="font-mono text-xs text-muted mb-6 max-w-2xl">
        Productos que rotan a la derecha del título de la home. Si no hay ningún slide activo,
        el hero se muestra como siempre, solo con el texto.
      </p>

      <HeroSlidesForm
        slides={slides.map((s) => {
          const esPersonalizada = s.imagenPublicId.startsWith('mat-x/hero/')
          const imgProducto = imagenPorProducto.get(s.productoId)
          // Si el slide hereda la imagen del producto, mostrar siempre la foto principal actual
          if (!esPersonalizada && imgProducto) {
            return {
              ...s,
              imagenUrl: imgProducto.url,
              imagenPublicId: imgProducto.publicId,
            }
          }
          return s
        })}
        productos={productos.map((p) => {
          const img = p.imagenes[0] ?? null
          return {
            id: p.id,
            nombre: p.nombre,
            activo: p.activo,
            marca: p.marca?.nombre ?? null,
            imagenUrl: img?.url ?? null,
            imagenPublicId: img?.publicId ?? null,
            imagenEscala: img?.escala ?? 100,
          }
        })}
      />
    </div>
  )
}
