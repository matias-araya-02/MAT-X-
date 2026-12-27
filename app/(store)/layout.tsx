import { Suspense } from 'react'
import { AnnouncementBar } from '@/components/layout/AnnouncementBar'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { SmoothScroll } from '@/components/layout/SmoothScroll'
import { LogoLoader } from '@/components/layout/LogoLoader'
import { NavigationProgress } from '@/components/layout/NavigationProgress'
import { FavoritosSync } from '@/components/layout/FavoritosSync'
import { WhatsAppFloat } from '@/components/layout/WhatsAppFloat'
import { prisma } from '@/lib/prisma'

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const config = await prisma.config.findUnique({
    where: { id: 1 },
    select: { descuentoTransferencia: true },
  })
  const categoriasNavbar = await prisma.categoria.findMany({
    where: { productos: { some: { activo: true } } },
    select: { nombre: true, slug: true },
    orderBy: [{ orden: 'asc' }, { nombre: 'asc' }],
  })

  return (
    <>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      <FavoritosSync />
      <LogoLoader />
      <SmoothScroll />
      <AnnouncementBar />
      <Navbar categorias={categoriasNavbar} />
      <main className="min-h-screen">{children}</main>
      <Footer categorias={categoriasNavbar} />
      <CartDrawer descuentoTransferencia={config?.descuentoTransferencia ?? 0} />
      <WhatsAppFloat />
    </>
  )
}
