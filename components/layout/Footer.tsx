import Link from 'next/link'
import Image from 'next/image'
import { Truck } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

export function Footer() {
  return (
    <footer className="relative overflow-hidden mt-8 md:mt-24 border-t border-primary/25 text-[#2E1065] bg-[linear-gradient(100deg,#F3EFFF_0%,#E9E1FE_35%,#D9CCFC_70%,#B9A3FA_100%)]">
      <div className="relative container mx-auto px-4 py-12 max-w-5xl">
        <div className="grid grid-cols-1 md:grid-cols-[auto_auto_auto] md:justify-center gap-8 md:gap-x-48">
          {/* Marca */}
          <div>
            <Link href="/" aria-label="MAT-X, ir al inicio" className="inline-block mb-3">
              <Image
                src="/logo.svg"
                alt="MAT-X"
                width={72}
                height={72}
                unoptimized
              />
            </Link>
            <p className="font-mono text-sm text-[#4C1D95]">
              Periféricos gaming de alto rendimiento.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-heading font-bold uppercase tracking-wider mb-4 text-[#2E1065]">Catálogo</h3>
            <ul className="space-y-2 font-mono text-sm text-[#4C1D95]">
              <li><Link href="/productos?categoria=teclados" className="hover:text-primary transition-colors">Teclados</Link></li>
              <li><Link href="/productos?categoria=auriculares" className="hover:text-primary transition-colors">Auriculares</Link></li>
              <li><Link href="/productos?categoria=cables" className="hover:text-primary transition-colors">Cables Coiled</Link></li>
              <li><Link href="/productos?categoria=controladoras" className="hover:text-primary transition-colors">Controladoras</Link></li>
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <h3 className="font-heading font-bold uppercase tracking-wider mb-4 text-[#2E1065]">Contacto</h3>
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
              className="inline-flex items-center gap-2 mt-4 bg-primary text-white hover:bg-primary/90 font-heading font-bold uppercase tracking-wider px-6 py-3 text-sm transition-colors duration-200"
            >
              <WhatsAppIcon size={16} />
              Escribinos por WhatsApp
            </a>
          </div>
        </div>

        <div className="border-t border-dashed border-primary/40 mt-8 pt-8">
          <p className="font-mono text-xs text-[#4C1D95] text-center">
            © {new Date().getFullYear()} MAT-X. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}