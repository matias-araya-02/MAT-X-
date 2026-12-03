import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { calcularPrecioFinal } from '@/lib/pricing'

// GET /api/buscar?q=... — autocompletado rápido de productos activos
export async function GET(request: NextRequest) {
  try {
    const q = new URL(request.url).searchParams.get('q')?.trim() ?? ''
    if (!q) {
      return NextResponse.json({ productos: [], descuentoTransferencia: 0 })
    }

    const terminos = q.split(/\s+/).filter(Boolean).slice(0, 5)

    const [productosRaw, config] = await Promise.all([
      prisma.producto.findMany({
        where: {
          activo: true,
          AND: terminos.map((termino) => ({
            OR: [
              { nombre: { contains: termino, mode: 'insensitive' } },
              { descripcion: { contains: termino, mode: 'insensitive' } },
              { sku: { contains: termino, mode: 'insensitive' } },
              { marca: { nombre: { contains: termino, mode: 'insensitive' } } },
              { categoria: { nombre: { contains: termino, mode: 'insensitive' } } },
            ],
          })),
        },
        select: {
          id: true,
          nombre: true,
          slug: true,
          precio: true,
          descuento: true,
          stock: true,
          categoria: { select: { nombre: true, slug: true } },
          marca: { select: { nombre: true } },
          imagenes: {
            orderBy: { orden: 'asc' },
            take: 1,
            select: { url: true },
          },
          variantes: {
            select: { stock: true },
          },
        },
        orderBy: [{ destacado: 'desc' }, { createdAt: 'desc' }],
        take: 6,
      }),
      prisma.config.findUnique({ where: { id: 1 }, select: { descuentoTransferencia: true } }),
    ])

    const descuentoTransferencia = config?.descuentoTransferencia ?? 0

    const productos = productosRaw.map((p) => {
      const precioFinal = calcularPrecioFinal(p.precio, p.descuento)
      const precioTransferencia =
        descuentoTransferencia > 0
          ? Math.round(precioFinal * (1 - descuentoTransferencia / 100))
          : null
      const stockTotal =
        p.variantes.length > 0
          ? p.variantes.reduce((acc, v) => acc + v.stock, 0)
          : p.stock

      return {
        id: p.id,
        nombre: p.nombre,
        slug: p.slug,
        precio: p.precio,
        precioFinal,
        descuento: p.descuento ?? 0,
        precioTransferencia,
        sinStock: stockTotal <= 0,
        categoria: p.categoria.nombre,
        marca: p.marca?.nombre ?? null,
        imagenUrl: p.imagenes[0]?.url ?? null,
      }
    })

    return NextResponse.json({ productos, descuentoTransferencia })
  } catch (error) {
    console.error('[GET /api/buscar]', error)
    return NextResponse.json({ error: 'Error al buscar productos' }, { status: 500 })
  }
}
