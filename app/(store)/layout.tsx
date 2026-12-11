import { AnnouncementBar } from '@/components/layout/AnnouncementBar'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { CartDrawer } from '@/components/cart/CartDrawer'
import { SmoothScroll } from '@/components/layout/SmoothScroll'
import { LogoLoader } from '@/components/layout/LogoLoader'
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

  return (
    <>
      <FavoritosSync />
      <LogoLoader />
      <SmoothScroll />
      <AnnouncementBar />
      <Navbar />
      <main className="min-h-screen">{children}</main>
      <Footer />
      <CartDrawer descuentoTransferencia={config?.descuentoTransferencia ?? 0} />
      <WhatsAppFloat />
    </>
  )
}
