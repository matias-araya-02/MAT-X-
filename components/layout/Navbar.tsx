'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { usePathname, useSearchParams } from 'next/navigation'
import { useCartStore } from '@/store/cart'
import { useBloqueoScroll } from '@/hooks/useBloqueoScroll'
import { ArrowRight, Menu, MessageCircle, Search, ShoppingCart, X } from 'lucide-react'
import { FavoritosMenu } from './FavoritosMenu'
import { SearchStrip } from './SearchStrip'

interface Props {
  /** Categorías con al menos un producto activo, obtenidas en el layout del store. */
  categorias: { nombre: string; slug: string }[]
  /** Link de WhatsApp para el pie del panel mobile (si es null/undefined, no se muestra el botón) */
  whatsappHref?: string | null
}

// ── Links de navegación (con estado "activo") ─────────────────────────────
type Variante = 'desktop' | 'panel'

interface ItemProps {
  href: string
  /** Slug de la categoría; null = "Todo" (sin categoría) */
  slug: string | null
  variante: Variante
  onClick?: () => void
  children: ReactNode
}

function clasesItem(variante: Variante, activo: boolean) {
  if (variante === 'desktop') {
    return `relative font-sans text-sm font-medium uppercase tracking-wider transition-colors hover:text-primary after:absolute after:inset-x-0 after:-bottom-1.5 after:h-0.5 after:origin-left after:bg-primary after:transition-transform after:duration-300 ${activo ? 'text-primary after:scale-x-100' : 'text-muted after:scale-x-0'
      }`
  }
  return `relative flex items-center border-b border-primary/10 py-3 pl-3 font-heading text-xl font-medium uppercase leading-none tracking-wide transition-colors hover:text-primary ${activo
    ? 'text-primary before:absolute before:left-0 before:top-1/2 before:h-6 before:w-1 before:-translate-y-1/2 before:bg-primary'
    : 'text-text'
    }`
}

function ItemVista({ activo, ...p }: ItemProps & { activo: boolean }) {
  return (
    <Link
      href={p.href}
      onClick={p.onClick}
      aria-current={activo ? 'page' : undefined}
      className={clasesItem(p.variante, activo)}
    >
      {p.children}
    </Link>
  )
}

// useSearchParams necesita Suspense: mientras carga se muestra el link sin estado activo
function ItemActivo(props: ItemProps) {
  const pathname = usePathname()
  const params = useSearchParams()
  const categoria = params?.get('categoria') ?? null
  const activo = pathname === '/productos' && (props.slug ? categoria === props.slug : !categoria)
  return <ItemVista {...props} activo={activo} />
}

function ItemNav(props: ItemProps) {
  return (
    <Suspense fallback={<ItemVista {...props} activo={false} />}>
      <ItemActivo {...props} />
    </Suspense>
  )
}

// ── Panel lateral (mobile) ────────────────────────────────────────────────
interface PanelProps {
  abierto: boolean
  onCerrar: () => void
  categorias: { nombre: string; slug: string }[]
  whatsappHref?: string | null
}

function PanelMovil({ abierto, onCerrar, categorias, whatsappHref }: PanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const cerrarRef = useRef<HTMLButtonElement>(null)

  useBloqueoScroll(abierto)

  // Mientras está abierto: foco dentro del panel, Escape y Tab atrapado
  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement as HTMLElement | null
    const t = window.setTimeout(() => cerrarRef.current?.focus(), 50)

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCerrar()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const f = panelRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      if (f.length === 0) return
      const primero = f[0]
      const ultimo = f[f.length - 1]
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.clearTimeout(t)
      window.removeEventListener('keydown', onKeyDown)
      previo?.focus()
    }
  }, [abierto, onCerrar])

  return (
    // Siempre montado para que la animación de salida funcione; "invisible" (con retraso por la
    // transición de visibility) lo saca del orden de tabulación y de los lectores de pantalla.
    <div
      id="menu-mobile"
      className={`fixed inset-0 z-[60] lg:hidden transition-[visibility] duration-300 ${abierto ? 'visible' : 'invisible'
        }`}
    >
      {/* Fondo oscuro */}
      <div
        aria-hidden
        onClick={onCerrar}
        className={`absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px] transition-opacity duration-300 motion-reduce:transition-none ${abierto ? 'opacity-100' : 'opacity-0'
          }`}
      />

      {/* Panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menú de navegación"
        className={`absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${abierto ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        {/* Cabecera: logo + cerrar (el logo lleva el mismo sangrado pl-3 que el texto de las opciones) */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-primary/10 px-4">
          <Link
            href="/"
            onClick={onCerrar}
            className="flex items-center pl-3"
            aria-label="Ir al inicio"
          >
            <Image src="/logo.svg" alt="MAT-X" width={40} height={40} unoptimized />
          </Link>
          <button
            ref={cerrarRef}
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar menú"
            className="-mr-2.5 p-2.5 text-muted transition-colors hover:text-primary"
          >
            <X size={22} strokeWidth={2} />
          </button>
        </div>

        {/* Links */}
        <nav aria-label="Navegación" className="flex-1 overflow-y-auto px-4 py-5">
          <ul>
            {categorias.map((cat) => (
              <li key={cat.slug}>
                <ItemNav
                  href={`/productos?categoria=${cat.slug}`}
                  slug={cat.slug}
                  variante="panel"
                  onClick={onCerrar}
                >
                  {cat.nombre}
                </ItemNav>
              </li>
            ))}
          </ul>

          {/* "Ver todo": misma tipografía, padding y alto que las opciones, con relleno violeta */}
          <Link
            href="/productos"
            onClick={onCerrar}
            className="mt-4 flex items-center justify-between bg-primary px-3 py-3 font-heading text-xl font-medium uppercase leading-none tracking-wide text-white transition-opacity hover:opacity-90"
          >
            Ver todo
            <ArrowRight size={20} aria-hidden />
          </Link>
        </nav>

        {/* Pie */}
        <div className="shrink-0 space-y-3 border-t border-primary/10 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline flex min-h-[44px] items-center justify-center gap-2 text-sm"
            >
              <MessageCircle size={18} aria-hidden />
              Pedí por WhatsApp
            </a>
          )}
          <p className="text-center font-mono text-xs text-muted">
            10% OFF con transferencia · Entregas en Mendoza
          </p>
        </div>
      </div>
    </div>
  )
}

// ── Navbar ────────────────────────────────────────────────────────────────
export function Navbar({ categorias, whatsappHref = null }: Props) {
  const pathname = usePathname()
  const headerRef = useRef<HTMLElement>(null)
  const searchBtnRef = useRef<HTMLButtonElement>(null)
  const favBtnRef = useRef<HTMLButtonElement>(null)
  const { totalItems, openCart } = useCartStore()
  const [mounted, setMounted] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [favoritosOpen, setFavoritosOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const cerrarMenu = useCallback(() => setMenuOpen(false), [])

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
    setFavoritosOpen(false)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Si la pantalla pasa a desktop con el panel abierto (rotar, redimensionar), se cierra
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => {
      if (mq.matches) setMenuOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // Cerrar barra de búsqueda o favoritos al hacer clic fuera del header o apretar Escape
  useEffect(() => {
    if (!searchOpen && !favoritosOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
        setFavoritosOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false)
          searchBtnRef.current?.focus()
        }
        if (favoritosOpen) {
          setFavoritosOpen(false)
          favBtnRef.current?.focus()
        }
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [searchOpen, favoritosOpen])

  const cantidad = mounted ? totalItems() : 0

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 border-b bg-white transition-[border-color,box-shadow] duration-300 ${scrolled
        ? 'border-primary/20 shadow-[0_4px_20px_-6px_rgba(124,58,237,0.25)]'
        : 'border-transparent shadow-none'
        }`}
    >
      <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4">
        {/* Hamburguesa (mobile) + logo */}
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => {
              setSearchOpen(false)
              setMenuOpen(true)
            }}
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            aria-haspopup="dialog"
            aria-label="Abrir menú"
            className="-ml-2.5 mr-1 p-2.5 text-muted transition-colors hover:text-primary lg:hidden"
          >
            <Menu size={22} strokeWidth={2} />
          </button>

          <Link href="/" className="flex items-center">
            <Image
              src="/logo.svg"
              alt="MAT-X"
              width={40}
              height={40}
              priority
              unoptimized
            />
          </Link>
        </div>

        {/* Categorías (desktop) */}
        <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
          {categorias.map((cat) => (
            <li key={cat.slug}>
              <ItemNav href={`/productos?categoria=${cat.slug}`} slug={cat.slug} variante="desktop">
                {cat.nombre}
              </ItemNav>
            </li>
          ))}
          <li>
            <ItemNav href="/productos" slug={null} variante="desktop">
              Todo
            </ItemNav>
          </li>
        </ul>

        {/* Acciones */}
        <div className="flex items-center gap-0.5 sm:gap-2">
          {/* Búsqueda */}
          <button
            ref={searchBtnRef}
            type="button"
            onClick={() => {
              setMenuOpen(false)
              setFavoritosOpen(false)
              setSearchOpen((v) => !v)
            }}
            aria-expanded={searchOpen}
            aria-controls="navbar-search-strip"
            aria-label={searchOpen ? 'Cerrar búsqueda' : 'Buscar productos'}
            className={`relative flex items-center justify-center p-2.5 transition-colors md:p-2 ${searchOpen ? 'text-primary' : 'text-muted hover:text-primary'
              }`}
          >
            <Search size={22} strokeWidth={1.75} />
          </button>

          <FavoritosMenu
            abierto={favoritosOpen}
            btnRef={favBtnRef}
            onToggle={() => {
              setMenuOpen(false)
              setSearchOpen(false)
              setFavoritosOpen((v) => !v)
            }}
            onCerrar={() => setFavoritosOpen(false)}
          />

          {/* Carrito */}
          <button
            onClick={() => {
              setSearchOpen(false)
              setFavoritosOpen(false)
              openCart()
            }}
            className="relative flex items-center justify-center p-2.5 text-muted transition-colors hover:text-primary md:p-2"
            aria-label="Abrir carrito"
          >
            <ShoppingCart size={22} strokeWidth={1.75} />
            {cantidad > 0 && (
              <span className="absolute right-0 top-0 grid h-4 min-w-[1rem] place-items-center rounded-full bg-primary px-1 font-sans text-[10px] font-bold leading-none tabular-nums text-white md:-right-0.5 md:-top-0.5">
                {cantidad}
              </span>
            )}
          </button>
        </div>
      </nav>

      {/* Barra de búsqueda desplegable */}
      <SearchStrip
        abierto={searchOpen}
        onCerrar={() => {
          setSearchOpen(false)
          searchBtnRef.current?.focus()
        }}
      />

      {/* Panel lateral mobile: va en un portal para quedar por encima de todo (botón de WhatsApp flotante, etc.) */}
      {mounted &&
        createPortal(
          <PanelMovil
            abierto={menuOpen}
            onCerrar={cerrarMenu}
            categorias={categorias}
            whatsappHref={whatsappHref}
          />,
          document.body,
        )}
    </header>
  )
}
