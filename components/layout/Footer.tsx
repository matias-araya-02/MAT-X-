import Link from 'next/link'
import Image from 'next/image'
import { Mail } from 'lucide-react'
import { WhatsAppIcon } from '@/components/icons/WhatsAppIcon'

const EMAIL = 'matixperifericos@gmail.com'
const TELEFONO_VISIBLE = '261 652-9330'
const WHATSAPP = '5492616529330'

const TIENDA = [
  { nombre: 'Inicio', href: '/' },
  { nombre: 'Todos los productos', href: '/productos' },
  { nombre: 'Teclados', href: '/productos?categoria=teclados' },
  { nombre: 'Auriculares', href: '/productos?categoria=auriculares' },
  { nombre: 'Cables Coiled', href: '/productos?categoria=cables' },
  { nombre: 'Controladoras', href: '/productos?categoria=controladoras' },
]

// Sin href se muestran como texto, para no llevar a páginas que todavía no existen.
// Cuando crees cada página, agregale su href y pasa a ser un link.
const AYUDA: { nombre: string; href?: string }[] = [
  { nombre: 'Envíos' },
  { nombre: 'Devoluciones y cambios' },
  { nombre: 'Política de privacidad' },
  { nombre: 'Términos y condiciones' },
  {
    nombre: 'Botón de arrepentimiento',
    href: `mailto:${EMAIL}?subject=${encodeURIComponent('Arrepentimiento de compra')}`,
  },
]

const CLASE_LINK = 'inline-block py-1 transition-colors hover:text-primary'

function Titulo({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-4 flex items-center gap-2.5 text-sm font-bold uppercase leading-none tracking-widest text-[#2E1065] md:mb-6">
      <span aria-hidden className="h-0.5 w-6 bg-primary/60" />
      {children}
    </h3>
  )
}

function Icono({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center bg-primary text-white">
      {children}
    </span>
  )
}

export function Footer() {
  return (
    <footer className="relative mt-8 overflow-hidden border-t border-primary/25 bg-[linear-gradient(100deg,#F3EFFF_0%,#E9E1FE_35%,#D9CCFC_70%,#B9A3FA_100%)] font-medium text-[#2E1065] md:mt-24">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:py-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr] lg:gap-x-12">
          {/* Marca */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" aria-label="MAT-X, ir al inicio" className="inline-block">
              <Image src="/logo.svg" alt="MAT-X" width={56} height={56} unoptimized />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#4C1D95]">
              Periféricos gaming de alto rendimiento. Teclados, auriculares y más.
            </p>
          </div>

          {/* Tienda */}
          <nav aria-label="Tienda">
            <Titulo>Tienda</Titulo>
            <ul className="space-y-1 text-sm text-[#4C1D95]">
              {TIENDA.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={CLASE_LINK}>
                    {item.nombre}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Ayuda */}
          <div>
            <Titulo>Ayuda</Titulo>
            <ul className="space-y-1 text-sm text-[#4C1D95]">
              {AYUDA.map((item) => (
                <li key={item.nombre}>
                  {item.href ? (
                    <a href={item.href} className={CLASE_LINK}>
                      {item.nombre}
                    </a>
                  ) : (
                    <span className="inline-block py-1">{item.nombre}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Contacto */}
          <div className="col-span-2 lg:col-span-1">
            <Titulo>Contacto</Titulo>
            <ul className="space-y-3 text-sm text-[#4C1D95]">
              <li>
                <a
                  href={`mailto:${EMAIL}`}
                  className="flex items-center gap-3 transition-colors hover:text-primary"
                >
                  <Icono>
                    <Mail size={16} strokeWidth={2} />
                  </Icono>
                  <span className="min-w-0 break-all">{EMAIL}</span>
                </a>
              </li>
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 transition-colors hover:text-primary"
                >
                  <Icono>
                    <WhatsAppIcon size={16} />
                  </Icono>
                  <span className="tabular-nums">{TELEFONO_VISIBLE}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-dashed border-primary/40 pt-5 md:mt-12 md:pt-8">
          <p className="text-center text-xs text-[#4C1D95]">
            © {new Date().getFullYear()} MAT-X. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  )
}