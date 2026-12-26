// Tipos y utilidades compartidas para opciones de variantes (Color, Tamaño, Largo, etc.)

export type TipoOpcionVariante = 'texto' | 'color'

export interface ValorOpcionVariante {
  valor: string
  hex?: string | null
}

export interface OpcionVariante {
  nombre: string
  tipo: TipoOpcionVariante
  valores: ValorOpcionVariante[]
}

export type AtributosVariante = Record<string, string>

const HEX_REGEX = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/

export function normalizarHex(hex?: string | null): string | undefined {
  if (typeof hex !== 'string') return undefined
  const limpio = hex.trim()
  if (!HEX_REGEX.test(limpio)) return undefined
  if (limpio.length === 4) {
    const [, r, g, b] = limpio
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }
  return limpio.toUpperCase()
}

export function esColorClaro(hex: string): boolean {
  const norm = normalizarHex(hex)
  if (!norm) return false
  const r = parseInt(norm.slice(1, 3), 16)
  const g = parseInt(norm.slice(3, 5), 16)
  const b = parseInt(norm.slice(5, 7), 16)
  // Luminancia percibida aproximada (0..255)
  const lum = (r * 299 + g * 587 + b * 114) / 1000
  return lum > 205
}

export function parsearOpcionesVariante(raw: unknown): OpcionVariante[] {
  if (!Array.isArray(raw)) return []
  const resultado: OpcionVariante[] = []

  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue
    const obj = item as { nombre?: unknown; tipo?: unknown; valores?: unknown }
    const nombre = typeof obj.nombre === 'string' ? obj.nombre.trim() : ''
    if (!nombre) continue

    const tipo: TipoOpcionVariante = obj.tipo === 'color' ? 'color' : 'texto'
    if (!Array.isArray(obj.valores)) continue

    const vistos = new Set<string>()
    const valores: ValorOpcionVariante[] = []

    for (const v of obj.valores) {
      if (typeof v === 'string') {
        const val = v.trim()
        const key = val.toLowerCase()
        if (!val || vistos.has(key)) continue
        vistos.add(key)
        valores.push({ valor: val })
      } else if (typeof v === 'object' && v !== null) {
        const vObj = v as { valor?: unknown; hex?: unknown }
        const val = typeof vObj.valor === 'string' ? vObj.valor.trim() : ''
        const key = val.toLowerCase()
        if (!val || vistos.has(key)) continue
        vistos.add(key)
        const hex =
          tipo === 'color' ? normalizarHex(typeof vObj.hex === 'string' ? vObj.hex : null) ?? '#000000' : undefined
        valores.push(hex ? { valor: val, hex } : { valor: val })
      }
    }

    if (valores.length > 0) {
      resultado.push({ nombre, tipo, valores })
    }
  }

  return resultado
}

export function parsearAtributosVariante(raw: unknown): AtributosVariante | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const attrs: AtributosVariante = {}
  let count = 0
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim()
    if (key && typeof v === 'string' && v.trim()) {
      attrs[key] = v.trim()
      count++
    }
  }
  return count > 0 ? attrs : null
}

/**
 * Construye la etiqueta visible de la variante respetando el orden de las opciones.
 * Ej: { Color: "Negro", Largo: "5m" } → "Negro / 5m"
 */
export function nombreDesdeAtributos(
  opciones: OpcionVariante[],
  atributos: AtributosVariante
): string {
  const partes: string[] = []
  for (const op of opciones) {
    const val = atributos[op.nombre]
    if (val) partes.push(val)
  }
  if (partes.length > 0) return partes.join(' / ')
  return Object.values(atributos).filter(Boolean).join(' / ')
}

/**
 * Clave canónica para comparar si dos combinaciones representan la misma variante.
 */
export function claveAtributos(
  opciones: OpcionVariante[],
  atributos: AtributosVariante
): string {
  const nombres = opciones.map((o) => o.nombre)
  return nombres
    .map((n) => `${n.trim().toLowerCase()}=${(atributos[n] ?? '').trim().toLowerCase()}`)
    .join('|')
}

/**
 * Producto cartesiano de los valores de las opciones activas.
 */
export function generarCombinaciones(opciones: OpcionVariante[]): AtributosVariante[] {
  const activas = opciones.filter((o) => o.nombre.trim() && o.valores.length > 0)
  if (activas.length === 0) return []

  let combos: AtributosVariante[] = [{}]
  for (const op of activas) {
    const siguientes: AtributosVariante[] = []
    for (const combo of combos) {
      for (const val of op.valores) {
        siguientes.push({ ...combo, [op.nombre]: val.valor })
      }
    }
    combos = siguientes
  }
  return combos
}

/**
 * Extrae los colores únicos para mostrar puntitos en las cards del catálogo.
 */
export function extraerColoresCard(
  opcionesRaw: unknown
): Array<{ valor: string; hex: string }> {
  const opciones = parsearOpcionesVariante(opcionesRaw)
  const vistos = new Set<string>()
  const colores: Array<{ valor: string; hex: string }> = []

  for (const op of opciones) {
    if (op.tipo !== 'color') continue
    for (const v of op.valores) {
      const hex = normalizarHex(v.hex)
      if (!hex) continue
      const key = v.valor.toLowerCase()
      if (vistos.has(key)) continue
      vistos.add(key)
      colores.push({ valor: v.valor, hex })
    }
  }

  return colores
}

/**
 * Busca el valor hex de un color a partir del nombre de la opción y su valor.
 */
export function buscarHexOpcion(
  opciones: OpcionVariante[],
  nombreOpcion: string,
  valor: string
): string | undefined {
  const op = opciones.find((o) => o.nombre === nombreOpcion && o.tipo === 'color')
  if (!op) return undefined
  const v = op.valores.find((x) => x.valor.toLowerCase() === valor.toLowerCase())
  return normalizarHex(v?.hex)
}
