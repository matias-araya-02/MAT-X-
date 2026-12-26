import Link from 'next/link'
import { calcularPrecioFinal } from '@/lib/pricing'
import { esColorClaro, extraerColoresCard } from '@/lib/variantes'
import type { Producto, Categoria, Marca, Imagen, Variante } from '@prisma/client'
import { CardAddToCartButton } from './CardAddToCartButton'
import { FavoritoButton } from './FavoritoButton'
import { CardImages } from './CardImages'

const MAX_COLORES_CARD = 6

type ProductoCard = Producto & {
  categoria: Pick<Categoria, 'nombre' | 'slug'>
  marca: Pick<Marca, 'nombre' | 'slug'> | null
  imagenes: (Pick<Imagen, 'url' | 'alt'> & { escala?: number })[]
  variantes: Pick<Variante, 'id' | 'nombre' | 'precio' | 'stock'>[]
}

interface Props {
  producto: ProductoCard
  descuentoTransferencia?: number
}

export function ProductCard({ producto, descuentoTransferencia = 0 }: Props) {
  const imagen = producto.imagenes[0]
  const precioFinal = calcularPrecioFinal(producto.precio, producto.descuento)
  const tieneDescuento = producto.descuento && producto.descuento > 0

  // Precio de transferencia: se aplica sobre el precio final (ya con descuento de producto)
  const precioTransferencia = descuentoTransferencia > 0
    ? Math.round(precioFinal * (1 - descuentoTransferencia / 100))
    : null

  // Stock
  const stockTotal = producto.variantes.length > 0
    ? producto.variantes.reduce((acc, v) => acc + v.stock, 0)
    : producto.stock
  const sinStock = stockTotal === 0

  // Puntitos de color (si el producto tiene alguna opción de tipo "color")
  const colores = extraerColoresCard(producto.opcionesVariante)
  const coloresVisibles = colores.slice(0, MAX_COLORES_CARD)
  const coloresExtra = colores.length - coloresVisibles.length

  return (
    <div className="product-card group relative flex h-full w-full flex-col bg-white">
      {/* Etiqueta categoría */}
      <Link href={`/productos/${producto.slug}`}>
        <div className="card-label truncate px-2.5 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-xs">
          {producto.categoria.nombre}
        </div>
      </Link>

      {/* Imágenes: se deslizan dentro de la card */}
      <CardImages
        imagenes={producto.imagenes}
        nombre={producto.nombre}
        href={`/productos/${producto.slug}`}
      >
        {tieneDescuento && (
          <span className="badge-discount absolute left-1.5 top-1.5 px-1.5 py-0.5 text-[10px] sm:left-2 sm:top-2 sm:px-2 sm:text-xs">
            -{producto.descuento}%
          </span>
        )}
        {sinStock && (
          <span className="absolute bottom-1.5 left-1.5 bg-zinc-800/80 px-1.5 py-0.5 font-mono text-[10px] text-white sm:bottom-2 sm:left-2 sm:px-2 sm:text-xs">
            Sin stock
          </span>
        )}
      </CardImages>

      <Link href={`/productos/${producto.slug}`} className="flex flex-none flex-col">
        {/* Info: un único gap define la separación entre marca → nombre → precio → transferencia */}
        <div className="flex flex-col gap-2 px-2.5 pb-0 pt-0 sm:gap-3 sm:px-4">
          {/* Marca */}
          {producto.marca && (
            <p className="font-mono text-[10px] font-bold uppercase leading-none tracking-wider text-primary sm:text-[13px]">
              {producto.marca.nombre}
            </p>
          )}

          {/* Nombre */}
          <h3 className="text-[13px] font-semibold leading-tight sm:text-base">
            {producto.nombre}
          </h3>

          {/* Puntitos de color */}
          {coloresVisibles.length > 0 && (
            <div
              className="flex flex-wrap items-center gap-1.5"
              aria-label={`Colores disponibles: ${colores.map((c) => c.valor).join(', ')}`}
            >
              {coloresVisibles.map((color) => (
                <span
                  key={color.valor}
                  title={color.valor}
                  className={`h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full shrink-0 border ${
                    esColorClaro(color.hex) ? 'border-zinc-400' : 'border-black/15'
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
              {coloresExtra > 0 && (
                <span className="font-mono text-[10px] leading-none text-muted">
                  +{coloresExtra}
                </span>
              )}
            </div>
          )}

          {/* Precio principal + transferencia */}
          <div>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 sm:gap-x-2 sm:gap-y-1">
              <span className="font-sans text-base font-bold leading-none text-text sm:text-2xl">
                ${precioFinal.toLocaleString('es-AR')}
              </span>
              {tieneDescuento && (
                <span className="font-mono text-[11px] leading-none text-muted line-through sm:text-base">
                  ${producto.precio.toLocaleString('es-AR')}
                </span>
              )}
            </div>

            {/* Precio por transferencia: chip verde suave (mismo lenguaje que el hero).
                Para volver al texto suelto en desktop, agregá: sm:bg-transparent sm:p-0 sm:text-green-600 */}
            {precioTransferencia && (
              <p className="mt-1.5 flex w-fit max-w-full items-baseline gap-1 bg-green-50 px-1.5 py-0.5 font-mono text-[10px] leading-snug text-green-700 sm:mt-2 sm:gap-1.5 sm:px-2 sm:text-[15px]">
                <span
                  className="shrink-0 text-[10px] font-bold leading-none text-primary sm:text-sm"
                  aria-hidden="true"
                >
                  ↳
                </span>
                <span>
                  ${precioTransferencia.toLocaleString('es-AR')}{' '}
                  <span className="sm:hidden">transferencia</span>
                  <span className="hidden sm:inline">con transferencia</span>
                </span>
              </p>
            )}
          </div>
        </div>
      </Link>

      {/* Favorito: fuera del Link para que no navegue */}
      <div className="absolute right-1.5 top-7 z-10 sm:right-2 sm:top-8">
        <FavoritoButton productoId={producto.id} nombre={producto.nombre} />
      </div>

      {/* Botón: pegado abajo */}
      <div className="mt-auto shrink-0 px-2.5 pb-2.5 pt-3 sm:px-4 sm:pb-4 sm:pt-[17px]">
        {producto.variantes.length > 0 && !sinStock ? (
          <Link href={`/productos/${producto.slug}`} className="btn-cart">
            Elegir opciones
          </Link>
        ) : (
          <CardAddToCartButton
            productoId={producto.id}
            nombre={producto.nombre}
            marca={producto.marca?.nombre}
            precio={precioFinal}
            imagen={imagen?.url}
            stock={stockTotal}
          />
        )}
      </div>
    </div>
  )
}