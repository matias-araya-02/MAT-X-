export interface SegmentoTexto {
  texto: string
  resaltado: boolean
}

const REGEX_CORCHETES = /(\[[^[\]]+\])/g
const REGEX_PORCENTAJE_OFF = /(\d+\s?%\s?OFF)/i

/**
 * Divide un texto del banner informativo en segmentos normales y resaltados.
 * Si hay marcadores `[...]`, resalta exactamente esos tramos; si no, mantiene
 * la detección automática de `<n>% OFF` por compatibilidad.
 */
export function parsearTextoResaltado(texto: string): SegmentoTexto[] {
  if (!texto) return []

  if (/\[[^[\]]+\]/.test(texto)) {
    return texto
      .split(REGEX_CORCHETES)
      .filter((t) => t.length > 0)
      .map((trozo) => {
        if (trozo.startsWith('[') && trozo.endsWith(']')) {
          return { texto: trozo.slice(1, -1), resaltado: true }
        }
        return { texto: trozo, resaltado: false }
      })
  }

  return texto
    .split(REGEX_PORCENTAJE_OFF)
    .filter((t) => t.length > 0)
    .map((trozo, i) => ({
      texto: trozo,
      resaltado: i % 2 === 1,
    }))
}
