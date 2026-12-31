import { z } from 'zod'

// Item de pedido que envía el cliente (solo IDs y cantidad)
export const pedidoItemSchema = z.object({
  productoId: z.string().min(1),
  varianteId: z.string().min(1).optional(),
  cantidad: z.number().int().min(1).max(10),
})

// Body del POST /api/pedidos
export const pedidoSchema = z.object({
  items: z.array(pedidoItemSchema).min(1).max(20),
  nombreCliente: z.string().trim().min(2, 'Ingresá tu nombre').max(100),
  telefono: z
    .string()
    .trim()
    .min(8, 'Ingresá un número de WhatsApp válido')
    .max(25, 'El número es demasiado largo')
    .refine((v) => v.replace(/\D/g, '').length >= 8, {
      message: 'Ingresá un número de WhatsApp válido',
    }),
  notas: z.string().trim().max(500).optional(),
})

export type PedidoItem = z.infer<typeof pedidoItemSchema>
export type PedidoInput = z.infer<typeof pedidoSchema>

export const destacadoHomeSlotSchema = z.object({
  orden: z.number().int().min(0).max(2),
  productoId: z.string().min(1),
  imagenUrl: z.string().url().startsWith('https://res.cloudinary.com/'),
  imagenPublicId: z.string().min(1),
  descripcion: z.string().trim().max(120).nullable().optional(),
})

export const destacadosHomeSchema = z
  .object({ slots: z.array(destacadoHomeSlotSchema).max(3) })
  .refine((d) => new Set(d.slots.map((s) => s.orden)).size === d.slots.length, {
    message: 'Hay posiciones repetidas',
  })

export const categoriaSchema = z
  .object({
    nombre: z.string().trim().min(1, 'El nombre es obligatorio').max(60),
    slug: z
      .string()
      .trim()
      .min(1, 'El slug es obligatorio')
      .max(60)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El slug solo admite minúsculas, números y guiones'),
    descripcion: z.string().trim().max(80).nullable().optional(),
    imagenUrl: z
      .string()
      .url()
      .startsWith('https://res.cloudinary.com/')
      .nullable()
      .optional(),
    imagenPublicId: z.string().trim().min(1).max(200).nullable().optional(),
    imagenEscala: z.number().int().min(20).max(100),
    imagenEscalaMobile: z.number().int().min(20).max(100).nullable().optional(),
    orden: z.number().int().min(0).max(999),
  })
  .refine((d) => !!d.imagenUrl === !!d.imagenPublicId, {
    message: 'La imagen es inválida',
  })

export const opcionVarianteValorSchema = z.object({
  valor: z.string().trim().min(1).max(60),
  hex: z
    .string()
    .trim()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Color hex inválido')
    .optional()
    .nullable(),
})

export const opcionVarianteSchema = z.object({
  nombre: z.string().trim().min(1).max(60),
  tipo: z.enum(['texto', 'color']),
  valores: z.array(opcionVarianteValorSchema).min(1).max(40),
})

export const varianteAdminSchema = z.object({
  id: z.string().min(1).optional(),
  nombre: z.string().trim().min(1).max(160),
  precio: z.number().int().positive().optional().nullable(),
  stock: z.number().int().min(0),
  orden: z.number().int().min(0).optional(),
  atributos: z.record(z.string(), z.string()).optional().nullable(),
  imagenId: z.string().min(1).optional().nullable(),
})

export const especificacionSchema = z.object({
  grupo: z.string().trim().max(100).optional(),
  label: z.string().trim().min(1).max(100),
  value: z.string().trim().min(1).max(300),
})

export const productoAdminSchema = z.object({
  nombre: z.string().min(2).max(200),
  slug: z.string().min(2).max(200),
  marcaId: z.string().optional().nullable(),
  sku: z.string().max(50).optional().nullable(),
  descripcion: z.string().max(5000).optional().nullable(),
  especificaciones: z.array(especificacionSchema).max(40).optional().nullable(),
  opcionesVariante: z.array(opcionVarianteSchema).max(6).optional().nullable(),
  precio: z.number().int().positive(),
  descuento: z.number().int().min(0).max(100).optional().nullable(),
  stock: z.number().int().min(0),
  activo: z.boolean(),
  destacado: z.boolean(),
  condicion: z.enum(['NUEVO', 'OPEN_BOX', 'USADO']).default('NUEVO'),
  detalleEstado: z.string().trim().max(300).optional().nullable(),
  categoriaId: z.string().min(1),
  variantes: z.array(varianteAdminSchema).optional(),
})

export const bannerParallaxSchema = z
  .object({
    activo: z.boolean(),
    imagenUrl: z.string().url().startsWith('https://res.cloudinary.com/').nullable(),
    imagenPublicId: z.string().trim().min(1).max(200).nullable(),
    overlay: z.number().int().min(0).max(80),
    altura: z.number().int().min(280).max(800),
    intensidad: z.number().int().min(0).max(100),
    anchoCompleto: z.boolean(),
    titulo: z.string().trim().max(120).nullable(),
    subtitulo: z.string().trim().max(200).nullable(),
    botonTexto: z.string().trim().max(40).nullable(),
    botonUrl: z.string().trim().max(300).nullable(),
  })
  .refine((d) => !!d.imagenUrl === !!d.imagenPublicId, {
    message: 'La imagen es inválida',
  })
  .refine((d) => !d.activo || !!d.imagenUrl, {
    message: 'Para mostrar la sección tenés que subir una imagen',
  })
  .refine((d) => !d.botonTexto || !!d.botonUrl, {
    message: 'El botón necesita un enlace',
  })
  .refine((d) => !d.botonUrl || /^(\/(?!\/)|https?:\/\/)/.test(d.botonUrl), {
    message: 'El enlace debe empezar con / o con https://',
  })



