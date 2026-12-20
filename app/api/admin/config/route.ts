import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { ICONOS_BENEFICIO } from '@/lib/beneficios'

const ICONO_IDS = ICONOS_BENEFICIO.map((i) => i.id) as [string, ...string[]]

const BeneficioSchema = z.object({
  icono: z.enum(ICONO_IDS),
  texto: z.string().trim().min(1).max(200),
})

const PatchConfigSchema = z.object({
  descuentoTransferencia: z.number().min(0).max(100),
  beneficiosProducto: z.array(BeneficioSchema).max(10).optional(),
})

// GET — obtener configuración actual
export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  // Upsert: si no existe la fila id=1, la crea con valores por defecto
  const config = await prisma.config.upsert({
    where: { id: 1 },
    create: { id: 1, descuentoTransferencia: 0 },
    update: {},
  })

  return NextResponse.json(config)
}

// PATCH — actualizar configuración
export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'No autorizado' }, { status: 401 })

  try {
    const body = await req.json()
    const parsed = PatchConfigSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Datos inválidos: revisá el descuento y los beneficios' },
        { status: 400 }
      )
    }

    const { descuentoTransferencia, beneficiosProducto } = parsed.data
    const descuento = Math.round(descuentoTransferencia)

    const config = await prisma.config.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        descuentoTransferencia: descuento,
        ...(beneficiosProducto !== undefined && { beneficiosProducto }),
      },
      update: {
        descuentoTransferencia: descuento,
        ...(beneficiosProducto !== undefined && { beneficiosProducto }),
      },
    })

    revalidatePath('/')
    revalidatePath('/productos')

    return NextResponse.json(config)
  } catch (error) {
    console.error('[PATCH /api/admin/config]', error)
    return NextResponse.json({ error: 'Error al actualizar configuración' }, { status: 500 })
  }
}
