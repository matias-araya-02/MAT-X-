import type { Metadata } from 'next'
import { FavoritosView } from '@/components/product/FavoritosView'

export const metadata: Metadata = {
  title: 'Favoritos',
  description: 'Tus productos guardados.',
  robots: { index: false }, // es una lista personal, no tiene sentido indexarla
}

export default function FavoritosPage() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:py-12">
      <h1 className="mb-6 flex items-center gap-3 font-heading text-2xl font-bold uppercase sm:mb-8 md:text-3xl">
        <span aria-hidden className="h-px w-6 bg-primary" />
        Favoritos
      </h1>
      <FavoritosView />
    </div>
  )
}
