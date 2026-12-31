import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { Prisma } from '@prisma/client'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { productoAdminSchema } from '@/lib/validations'
import { parsearOpcionesVariante } from '@/lib/variantes'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = productoAdminSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { variantes, opcionesVariante, ...productoData } = parsed.data

    // Verificar slug único
    const existingSlug = await prisma.producto.findUnique({ where: { slug: productoData.slug } })
    if (existingSlug) {
      return NextResponse.json({ error: 'Ya existe un producto con ese slug' }, { status: 409 })
    }

    // Verificar SKU único si se proporcionó
    if (productoData.sku) {
      const existingSku = await prisma.producto.findUnique({ where: { sku: productoData.sku } })
      if (existingSku) {
        return NextResponse.json({ error: 'Ya existe un producto con ese SKU' }, { status: 409 })
      }
    }

    // Verificar que la marca exista (si se eligió una)
    if (productoData.marcaId) {
      const marca = await prisma.marca.findUnique({ where: { id: productoData.marcaId } })
      if (!marca) {
        return NextResponse.json({ error: 'La marca elegida no existe' }, { status: 400 })
      }
    }

    const opcionesLimpias = parsearOpcionesVariante(opcionesVariante)

    const producto = await prisma.producto.create({
      data: {
        ...productoData,
        sku: productoData.sku || null,
        marcaId: productoData.marcaId || null,
        descripcion: productoData.descripcion || null,
        detalleEstado:
          productoData.condicion === 'NUEVO' ? null : productoData.detalleEstado || null,
        especificaciones:
          productoData.especificaciones && productoData.especificaciones.length > 0
            ? productoData.especificaciones
            : undefined,
        opcionesVariante:
          opcionesLimpias.length > 0
            ? (opcionesLimpias as unknown as Prisma.InputJsonValue)
            : undefined,
        descuento: productoData.descuento || null,
        variantes:
          variantes && variantes.length > 0
            ? {
                create: variantes.map((v, i) => ({
                  nombre: v.nombre,
                  precio: v.precio ?? null,
                  stock: v.stock,
                  orden: v.orden ?? i,
                  atributos:
                    v.atributos && Object.keys(v.atributos).length > 0
                      ? (v.atributos as Prisma.InputJsonValue)
                      : undefined,
                })),
              }
            : undefined,
      },
      include: {
        variantes: { orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] },
        categoria: true,
      },
    })

    revalidatePath('/')
    revalidatePath('/productos')

    return NextResponse.json({ ok: true, producto })
  } catch (error) {
    console.error('[POST /api/admin/productos]', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
