'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useCartStore } from '@/store/cart'
import { Menu, X } from 'lucide-react'
import { FavoritosMenu } from './FavoritosMenu'
import { PixelCart } from './PixelCart'
import { PixelSearch } from './PixelSearch'
import { SearchStrip } from './SearchStrip'

const CATEGORIAS = [
  { nombre: 'Teclados', slug: 'teclados' },
  { nombre: 'Auriculares', slug: 'auriculares' },
  { nombre: 'Cables', slug: 'cables' },
  { nombre: 'Controladoras', slug: 'controladoras' },
]

export function Navbar() {
  const pathname = usePathname()
  const headerRef = useRef<HTMLElement>(null)
  const searchBtnRef = useRef<HTMLButtonElement>(null)
  const { totalItems, openCart } = useCartStore()
  const [mounted, setMounted] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => setMounted(true), [])

  useEffect(() => {
    setMenuOpen(false)
    setSearchOpen(false)
  }, [pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Cerrar barra de búsqueda al hacer clic fuera del header o apretar Escape
  useEffect(() => {
    if (!searchOpen) return
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false)
        searchBtnRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [searchOpen])

  const cantidad = mounted ? totalItems() : 0

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 border-b bg-white transition-[border-color,box-shadow] duration-300 ${
        scrolled
          ? 'border-primary/20 shadow-[0_4px_20px_-6px_rgba(124,58,237,0.25)]'
          : 'border-transparent shadow-none'
      }`}
    >
      <nav className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4">
        {/* Logo */}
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

        {/* Categorías (desktop) */}
        <ul className="hidden md:flex items-center gap-8">
          {CATEGORIAS.map((cat) => (
            <li key={cat.slug}>
              <Link
                href={`/productos?categoria=${cat.slug}`}
                className="font-sans font-medium text-sm uppercase tracking-wider text-muted hover:text-primary transition-colors"
              >
                {cat.nombre}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/productos"
              className="font-sans font-medium text-sm uppercase tracking-wider text-muted hover:text-primary transition-colors"
            >
              Todo
            </Link>
          </li>
        </ul>

        {/* Acciones */}
        <div className="flex items-center gap-2">
          {/* Búsqueda */}
          <button
            ref={searchBtnRef}
            type="button"
            onClick={() => {
              setMenuOpen(false)
              setSearchOpen((v) => !v)
            }}
            aria-expanded={searchOpen}
            aria-controls="navbar-search-strip"
            aria-label={searchOpen ? 'Cerrar búsqueda' : 'Buscar productos'}
            className={`relative flex items-center justify-center p-2 transition-colors ${
              searchOpen ? 'text-primary' : 'text-muted hover:text-primary'
            }`}
          >
            <PixelSearch size={22} />
          </button>

          <FavoritosMenu />

          {/* Carrito */}
          <button
            onClick={openCart}
            className="relative flex items-center justify-center p-2 text-muted transition-colors hover:text-primary"
            aria-label="Abrir carrito"
          >
            <PixelCart size={22} />
            {cantidad > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-[1rem] place-items-center rounded-full bg-primary px-1 font-sans text-[10px] font-bold leading-none tabular-nums text-white">
                {cantidad}
              </span>
            )}
          </button>

          {/* Hamburguesa (mobile) */}
          <button
            onClick={() => {
              setSearchOpen(false)
              setMenuOpen(!menuOpen)
            }}
            className="md:hidden p-2 text-muted hover:text-primary transition-colors"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {menuOpen ? <X size={22} strokeWidth={2} /> : <Menu size={22} strokeWidth={2} />}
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

      {/* Menú mobile */}
      {menuOpen && (
        <div className="md:hidden border-t border-primary/10 bg-white">
          <ul className="mx-auto w-full max-w-7xl space-y-1 px-4 py-4">
            {CATEGORIAS.map((cat) => (
              <li key={cat.slug}>
                <Link
                  href={`/productos?categoria=${cat.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className="block py-2.5 px-3 font-sans font-medium text-sm uppercase tracking-wider text-muted hover:text-primary hover:bg-surface transition-colors"
                >
                  {cat.nombre}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/productos"
                onClick={() => setMenuOpen(false)}
                className="block py-2.5 px-3 font-sans font-medium text-sm uppercase tracking-wider text-muted hover:text-primary hover:bg-surface transition-colors"
              >
                Ver todo
              </Link>
            </li>
          </ul>
        </div>
      )}
    </header>
  )
}