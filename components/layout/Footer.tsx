import Link from 'next/link'
import Image from 'next/image'
import { Truck } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

export function Footer() {
  return (
    <footer className="relative overflow-hidden mt-24 text-white bg-[linear-gradient(135deg,#5B21B6_0%,#6D28D9_50%,#8B5CF6_100%)]">
      {/* Glows suaves en esquinas opuestas para equilibrar el color */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_10%_0%,rgba(196,181,253,0.30),transparent_50%),radial-gradient(ellipse_at_90%_100%,rgba(221,214,254,0.25),transparent_55%)]"
      />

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
                className="brightness-0 invert"
              />
            </Link>
            <p className="font-mono text-sm text-white/85">
              Periféricos gaming de alto rendimiento.
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-heading font-bold uppercase tracking-wider mb-4 text-white">Catálogo</h3>
            <ul className="space-y-2 font-mono text-sm text-white/85">
              <li><Link href="/productos?categoria=teclados" className="hover:text-white transition-colors">Teclados</Link></li>
              <li><Link href="/productos?categoria=auriculares" className="hover:text-white transition-colors">Auriculares</Link></li>
              <li><Link href="/productos?categoria=cables" className="hover:text-white transition-colors">Cables Coiled</Link></li>
              <li><Link href="/productos?categoria=controladoras" className="hover:text-white transition-colors">Controladoras</Link></li>
            </ul>
          </div>

          {/* Contacto */}
          <div>
            <h3 className="font-heading font-bold uppercase tracking-wider mb-4 text-white">Contacto</h3>
            <div className="space-y-2 font-mono text-sm text-white/85">
              <p className="flex items-center gap-2">
                <Truck size={16} strokeWidth={2} className="text-accent flex-shrink-0" />
                Envíos a todo el país.
              </p>
              <p className="flex items-center gap-2">
                <WhatsAppIcon size={16} className="text-accent flex-shrink-0" />
                Se coordina por WhatsApp.
              </p>
            </div>
            <a
              href={`https://wa.me/${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-4 bg-white text-primary hover:bg-accent font-heading font-bold uppercase tracking-wider px-6 py-3 text-sm transition-colors duration-200"
            >
              <WhatsAppIcon size={16} />
              Escribinos por WhatsApp
            </a>
          </div>
        </div>

        <div className="border-t border-dashed border-white/30 mt-8 pt-8">
          <p className="font-mono text-xs text-white/80 text-center">
            © {new Date().getFullYear()} MAT-X. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}