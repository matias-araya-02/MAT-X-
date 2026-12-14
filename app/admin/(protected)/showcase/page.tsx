import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { ShowcaseForm } from '@/components/admin/ShowcaseForm'

export const metadata: Metadata = { title: 'Showcase | Admin MAT-X' }
export const dynamic = 'force-dynamic'

export default async function AdminShowcasePage() {
  const banner = await prisma.bannerShowcase.findUnique({ where: { id: 1 } })

  return (
    <div>
      <h1 className="font-heading text-3xl font-bold uppercase mb-2">Banner Showcase</h1>
      <p className="font-mono text-xs text-muted mb-6 max-w-2xl">
        Bloque oscuro de ancho completo entre &quot;Más vendidos&quot; y &quot;Categorías&quot;.
        Ideal para destacar un producto insignia con sus características.
      </p>

      <ShowcaseForm
        inicial={
          banner
            ? {
                activo: banner.activo,
                etiqueta: banner.etiqueta,
                titulo: banner.titulo,
                palabraFondo: banner.palabraFondo,
                descripcion: banner.descripcion,
                items: banner.items,
                botonTexto: banner.botonTexto,
                botonUrl: banner.botonUrl,
                imagenUrl: banner.imagenUrl,
                imagenPublicId: banner.imagenPublicId,
                imagenEscala: banner.imagenEscala,
              }
            : null
        }
      />
    </div>
  )
}
