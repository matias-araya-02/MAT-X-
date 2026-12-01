import type { Metadata } from 'next'
import { prisma } from '@/lib/prisma'
import { BannerInfoForm } from '@/components/admin/BannerInfoForm'

export const metadata: Metadata = { title: 'Banner Info | Admin MAT-X' }
export const dynamic = 'force-dynamic'

export default async function AdminBannerInfoPage() {
  const banner = await prisma.bannerInfo.findUnique({ where: { id: 1 } })

  return (
    <div>
      <h1 className="font-heading text-3xl font-bold uppercase mb-2">Banner Informativo</h1>
      <p className="font-mono text-xs text-muted mb-6 max-w-2xl">
        Franja informativa ubicada debajo del Showcase. Podés ponerle una imagen de fondo y el
        texto que quieras (fijo o en movimiento como la barra superior).
      </p>

      <BannerInfoForm
        banner={
          banner
            ? {
                activo: banner.activo,
                imagenUrl: banner.imagenUrl,
                imagenPublicId: banner.imagenPublicId,
                overlay: banner.overlay,
                altura: banner.altura,
                anchoCompleto: banner.anchoCompleto,
                marquee: banner.marquee,
                texto: banner.texto,
              }
            : null
        }
      />
    </div>
  )
}
