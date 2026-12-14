import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { eliminarImagen } from '@/lib/cloudinary'
import { z } from 'zod'

const enlaceValido = (u: string) =>
  (u.startsWith('/') && !u.startsWith('//')) || /^https?:\/\//i.test(u)

const BodySchema = z
  .object({
    activo: z.boolean(),
    etiqueta: z.string().trim().max(80, 'La etiqueta es demasiado larga').nullable().optional(),
    titulo: z.string().trim().max(80, 'El título es demasiado largo').nullable().optional(),
    palabraFondo: z.string().trim().max(40, 'La palabra de fondo es demasiado larga').nullable().optional(),
    descripcion: z.string().trim().max(400, 'La descripción es demasiado larga').nullable().optional(),
    items: z.array(z.string().trim().min(1).max(120)).max(6, 'Máximo 6 características'),
    botonTexto: z.string().trim().max(40, 'El texto del botón es demasiado largo').nullable().optional(),
    botonUrl: z
      .string()
      .trim()
      .max(300)
      .refine(enlaceValido, 'El enlace debe empezar con / o con https://')
      .nullable()
      .optional(),
    imagenUrl: z
      .string()
      .trim()
      .max(500)
      .refine((u) => u.startsWith('https://res.cloudinary.com/'), 'Imagen inválida')
      .nullable()
      .optional(),
    imagenPublicId: z.string().trim().max(300).nullable().optional(),
    imagenEscala: z.number().int().min(30).max(150).optional(),
  })
  .refine((d) => !!d.imagenUrl === !!d.imagenPublicId, {
    message: 'La imagen es inválida',
  })
  .refine((d) => !d.activo || !!d.titulo, {
    message: 'Para mostrar el banner necesitás un título',
  })
  .refine((d) => !d.botonTexto || !!d.botonUrl, {
    message: 'El botón necesita un enlace',
  })

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const parsed = BodySchema.safeParse(await req.json())
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Datos inválidos' },
        { status: 400 }
      )
    }

    const d = parsed.data
    const anterior = await prisma.bannerShowcase.findUnique({
      where: { id: 1 },
      select: { imagenPublicId: true },
    })

    const data = {
      activo: d.activo,
      etiqueta: d.etiqueta?.trim() || null,
      titulo: d.titulo?.trim() || null,
      palabraFondo: d.palabraFondo?.trim() || null,
      descripcion: d.descripcion?.trim() || null,
      items: d.items.map((x) => x.trim()).filter(Boolean),
      botonTexto: d.botonTexto?.trim() || null,
      botonUrl: d.botonUrl?.trim() || null,
      imagenUrl: d.imagenUrl ?? null,
      imagenPublicId: d.imagenUrl ? (d.imagenPublicId ?? null) : null,
      imagenEscala: d.imagenEscala ?? 100,
    }

    await prisma.bannerShowcase.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    })

    // Limpiar imagen anterior de Cloudinary si fue reemplazada o quitada
    if (anterior?.imagenPublicId && anterior.imagenPublicId !== data.imagenPublicId) {
      await Promise.allSettled([eliminarImagen(anterior.imagenPublicId)])
    }

    revalidatePath('/')
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[PUT /api/admin/showcase]', error)
    return NextResponse.json({ error: 'Error al guardar' }, { status: 500 })
  }
}
