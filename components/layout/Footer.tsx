import Link from 'next/link'
import Image from 'next/image'
import { Truck } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

export function Footer() {
  return (
    <footer className="relative overflow-hidden mt-8 md:mt-24 border-t border-primary/25 text-[#2E1065] bg-[linear-gradient(100deg,#F3EFFF_0%,#E9E1FE_35%,#D9CCFC_70%,#B9A3FA_100%)]">
      <div className="relative mx-auto w-full max-w-7xl px-4 py-8 sm:py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-x-12 lg:gap-x-24">
          {/* Marca */}
          <div>
            <Link href="/" aria-label="MAT-X, ir al inicio" className="mb-2 inline-block md:mb-3">
              <Image
                src="/logo.svg"
                alt="MAT-X"
                width={72}
                height={72}
                unoptimized
                className="h-14 w-14 md:h-[72px] md:w-[72px]"
              />
            </Link>
            <p className="font-mono text-sm text-[#4C1D95]">
              Periféricos gaming de alto rendimiento.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="mb-3 font-heading font-bold uppercase tracking-wider text-[#2E1065] md:mb-4">Catálogo</h3>
            <ul className="space-y-1 font-mono text-sm text-[#4C1D95] md:space-y-2">
              <li><Link href="/productos?categoria=teclados" className="block py-1 transition-colors hover:text-primary md:py-0">Teclados</Link></li>
              <li><Link href="/productos?categoria=auriculares" className="block py-1 transition-colors hover:text-primary md:py-0">Auriculares</Link></li>
              <li><Link href="/productos?categoria=cables" className="block py-1 transition-colors hover:text-primary md:py-0">Cables Coiled</Link></li>
              <li><Link href="/productos?categoria=controladoras" className="block py-1 transition-colors hover:text-primary md:py-0">Controladoras</Link></li>
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <h3 className="mb-3 font-heading font-bold uppercase tracking-wider text-[#2E1065] md:mb-4">Contacto</h3>
            <div className="space-y-2 font-mono text-sm text-[#4C1D95]">
              <p className="flex items-center gap-2">
                <Truck size={16} strokeWidth={2} className="text-primary flex-shrink-0" />
                Envíos a todo el país.
              </p>
              <p className="flex items-center gap-2">
                <WhatsAppIcon size={16} className="text-primary flex-shrink-0" />
                Se coordina por WhatsApp.
              </p>
            </div>
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 flex w-full items-center justify-center gap-2 bg-primary px-6 py-3 font-heading text-sm font-bold uppercase tracking-wider text-white transition-colors duration-200 hover:bg-primary/90 md:inline-flex md:w-auto"
            >
              <WhatsAppIcon size={16} />
              Escribinos por WhatsApp
            </a>
          </div>
        </div>

        <div className="mt-6 border-t border-dashed border-primary/40 pt-5 md:mt-8 md:pt-8">
          <p className="font-mono text-xs text-[#4C1D95] text-center">
            © {new Date().getFullYear()} MAT-X. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}
