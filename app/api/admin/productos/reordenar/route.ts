import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'

const reordenarSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
})

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = reordenarSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Lista de IDs inválida' }, { status: 400 })
    }

    const { ids } = parsed.data

    await prisma.$transaction(
      ids.map((id, orden) =>
        prisma.producto.update({
          where: { id },
          data: { orden },
        })
      )
    )

    revalidatePath('/admin/productos')
    revalidatePath('/')
    revalidatePath('/productos')

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('[PATCH /api/admin/productos/reordenar]', error)
    return NextResponse.json({ error: 'Error al guardar el orden' }, { status: 500 })
  }
}
