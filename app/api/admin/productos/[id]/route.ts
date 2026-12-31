import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { Prisma } from '@prisma/client'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { productoAdminSchema } from '@/lib/validations'
import { parsearOpcionesVariante } from '@/lib/variantes'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  const body = await req.json()

  // Si es un toggle rápido (activo/destacado), manejar simple
  if (Object.keys(body).length <= 2 && ('activo' in body || 'destacado' in body)) {
    const producto = await prisma.producto.update({
      where: { id },
      data: {
        ...(typeof body.activo === 'boolean' && { activo: body.activo }),
        ...(typeof body.destacado === 'boolean' && { destacado: body.destacado }),
      },
    })
    revalidatePath('/')
    revalidatePath('/productos')
    revalidatePath(`/productos/${producto.slug}`)
    return NextResponse.json({ ok: true, activo: producto.activo, destacado: producto.destacado })
  }

  // Edición completa
  try {
    const parsed = productoAdminSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const { variantes, opcionesVariante, ...productoData } = parsed.data

    // Verificar slug único (excluyendo el producto actual)
    const existingSlug = await prisma.producto.findFirst({
      where: { slug: productoData.slug, NOT: { id } },
    })
    if (existingSlug) {
      return NextResponse.json({ error: 'Ya existe otro producto con ese slug' }, { status: 409 })
    }

    // Verificar que el SKU no choque con otro producto
    if (productoData.sku) {
      const existingSku = await prisma.producto.findFirst({
        where: { sku: productoData.sku, NOT: { id } },
      })
      if (existingSku) {
        return NextResponse.json({ error: 'Ya existe otro producto con ese SKU' }, { status: 409 })
      }
    }

    // Verificar que la marca exista (si se eligió una)
    if (productoData.marcaId) {
      const marca = await prisma.marca.findUnique({ where: { id: productoData.marcaId } })
      if (!marca) {
        return NextResponse.json({ error: 'La marca elegida no existe' }, { status: 400 })
      }
    }

    // Verificar que las imágenes asociadas a variantes pertenezcan a este producto
    if (variantes && variantes.some((v) => v.imagenId)) {
      const imagenesProducto = await prisma.imagen.findMany({
        where: { productoId: id },
        select: { id: true },
      })
      const validImagenIds = new Set(imagenesProducto.map((img) => img.id))
      for (const v of variantes) {
        if (v.imagenId && !validImagenIds.has(v.imagenId)) {
          return NextResponse.json(
            { error: 'Una de las imágenes vinculadas no pertenece a este producto' },
            { status: 400 }
          )
        }
      }
    }

    const opcionesLimpias =
      opcionesVariante !== undefined ? parsearOpcionesVariante(opcionesVariante) : undefined

    await prisma.$transaction(async (tx) => {
      // Actualizar datos del producto
      await tx.producto.update({
        where: { id },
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
              : Prisma.JsonNull,
          ...(opcionesLimpias !== undefined && {
            opcionesVariante:
              opcionesLimpias.length > 0
                ? (opcionesLimpias as unknown as Prisma.InputJsonValue)
                : Prisma.JsonNull,
          }),
          descuento: productoData.descuento || null,
        },
      })

      // Sincronizar variantes preservando el id de las existentes
      if (variantes !== undefined) {
        const existentes = await tx.variante.findMany({
          where: { productoId: id },
          select: { id: true },
        })
        const idsExistentes = new Set(existentes.map((e) => e.id))
        const idsConservar = new Set<string>()

        for (let i = 0; i < variantes.length; i++) {
          const v = variantes[i]
          const data = {
            nombre: v.nombre,
            precio: v.precio ?? null,
            stock: v.stock,
            orden: v.orden ?? i,
            atributos:
              v.atributos && Object.keys(v.atributos).length > 0
                ? (v.atributos as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            imagenId: v.imagenId ?? null,
          }

          if (v.id && idsExistentes.has(v.id)) {
            idsConservar.add(v.id)
            await tx.variante.update({
              where: { id: v.id },
              data,
            })
          } else {
            const creada = await tx.variante.create({
              data: {
                ...data,
                productoId: id,
              },
              select: { id: true },
            })
            idsConservar.add(creada.id)
          }
        }

        const idsEliminar = existentes
          .map((e) => e.id)
          .filter((existingId) => !idsConservar.has(existingId))

        if (idsEliminar.length > 0) {
          await tx.variante.deleteMany({
            where: {
              productoId: id,
              id: { in: idsEliminar },
            },
          })
        }
      }
    })

    const productoFinal = await prisma.producto.findUnique({
      where: { id },
      include: {
        variantes: { orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] },
        imagenes: { orderBy: { orden: 'asc' } },
        categoria: true,
      },
    })

    revalidatePath('/')
    revalidatePath('/productos')
    if (productoFinal?.slug) revalidatePath(`/productos/${productoFinal.slug}`)

    return NextResponse.json({ ok: true, producto: productoFinal })
  } catch (error) {
    console.error('[PATCH /api/admin/productos/[id]]', error)
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  const producto = await prisma.producto.findUnique({
    where: { id },
    include: {
      variantes: { orderBy: [{ orden: 'asc' }, { nombre: 'asc' }] },
      categoria: true,
      imagenes: { orderBy: { orden: 'asc' } },
    },
  })

  if (!producto) return NextResponse.json({ error: 'No encontrado' }, { status: 404 })
  return NextResponse.json(producto)
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  const { id } = await params
  const eliminado = await prisma.producto.delete({ where: { id } })
  revalidatePath('/')
  revalidatePath('/productos')
  revalidatePath(`/productos/${eliminado.slug}`)
  return NextResponse.json({ ok: true })
}
