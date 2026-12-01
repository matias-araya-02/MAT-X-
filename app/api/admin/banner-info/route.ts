import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { eliminarImagen } from '@/lib/cloudinary'
import { z } from 'zod'

const BodySchema = z
  .object({
    activo: z.boolean(),
    imagenUrl: z
      .string()
      .trim()
      .max(500)
      .refine((u) => u.startsWith('https://res.cloudinary.com/'), 'Imagen inválida')
      .nullable()
      .optional(),
    imagenPublicId: z.string().trim().max(300).nullable().optional(),
    overlay: z.number().int().min(0).max(80),
    altura: z.number().int().min(56).max(400),
    anchoCompleto: z.boolean(),
    marquee: z.boolean(),
    texto: z.string().trim().max(300, 'El texto es demasiado largo').nullable().optional(),
  })
  .refine((d) => !!d.imagenUrl === !!d.imagenPublicId, {
    message: 'La imagen es inválida',
  })
  .refine((d) => !d.activo || !!(d.texto?.trim() || d.imagenUrl), {
    message: 'Para mostrar el banner cargá un texto o una imagen de fondo',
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
    const anterior = await prisma.bannerInfo.findUnique({
      where: { id: 1 },
      select: { imagenPublicId: true },
    })

    const data = {
      activo: d.activo,
      imagenUrl: d.imagenUrl ?? null,
      imagenPublicId: d.imagenUrl ? (d.imagenPublicId ?? null) : null,
      overlay: d.overlay,
      altura: d.altura,
      anchoCompleto: d.anchoCompleto,
      marquee: d.marquee,
      texto: d.texto?.trim() || null,
    }

    await prisma.bannerInfo.upsert({
      where: { id: 1 },
      create: { id: 1, ...data },
      update: data,
    })

    if (anterior?.imagenPublicId && anterior.imagenPublicId !== data.imagenPublicId) {
      await Promise.allSettled([eliminarImagen(anterior.imagenPublicId)])
    }

    revalidatePath('/')
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[PUT /api/admin/banner-info]', error)
    return NextResponse.json({ error: 'Error al guardar' }, { status: 500 })
  }
}
