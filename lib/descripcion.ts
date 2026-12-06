/**
 * Utilidades para pegar descripciones con formato (listas y negritas) desde el
 * portapapeles y renderizarlas de forma segura en la tienda sin usar HTML crudo.
 */

export type BloqueDescripcion =
  | { tipo: 'parrafo'; lineas: string[] }
  | { tipo: 'lista-ul'; items: string[] }
  | { tipo: 'lista-ol'; items: string[] }

export interface SegmentoInline {
  texto: string
  negrita: boolean
}

const ETIQUETAS_IGNORADAS = new Set([
  'STYLE',
  'SCRIPT',
  'HEAD',
  'META',
  'LINK',
  'TITLE',
  'NOSCRIPT',
])

const ETIQUETAS_ENCABEZADO = new Set(['H1', 'H2', 'H3', 'H4', 'H5', 'H6'])

const ETIQUETAS_BLOQUE = new Set([
  'P',
  'DIV',
  'SECTION',
  'ARTICLE',
  'HEADER',
  'FOOTER',
  'BLOCKQUOTE',
  'PRE',
  'TR',
])

const REGEX_VINETA_INICIO = /^[ \t]*(?:[-*•◦▪‣·])[ \t]+(.+)$/
const REGEX_NUMERADA_INICIO = /^[ \t]*\d+[.)][ \t]+(.+)$/
const REGEX_LIMPIAR_VINETA_LI = /^[•·◦▪‣\-*]\s+/

function esElementoNegrita(el: Element): boolean {
  const tag = el.tagName.toUpperCase()
  const fontWeight = (el as HTMLElement).style?.fontWeight?.trim().toLowerCase() ?? ''

  // Google Docs envuelve todo el fragmento en <b style="font-weight:normal;">
  if (tag === 'B' || tag === 'STRONG') {
    if (fontWeight === 'normal' || fontWeight === '400' || fontWeight === '300') {
      return false
    }
    return true
  }

  if (!fontWeight) return false
  if (fontWeight === 'bold' || fontWeight === 'bolder') return true
  const pesoNumerico = Number(fontWeight)
  return Number.isFinite(pesoNumerico) && pesoNumerico >= 600
}

function envolverNegrita(texto: string): string {
  const sinSaltosExtremos = texto.replace(/^\n+|\n+$/g, '')
  if (!sinSaltosExtremos.trim()) return texto

  return texto
    .split('\n')
    .map((linea) => {
      const match = linea.match(/^(\s*)(.*?)(\s*)$/)
      if (!match) return linea
      const [, inicio, centro, fin] = match
      if (!centro) return linea
      const limpio = centro.replace(/\*\*/g, '')
      return `${inicio}**${limpio}**${fin}`
    })
    .join('\n')
}

function limpiarTextoNodo(valor: string): string {
  return valor
    .replace(/\u00a0/g, ' ')
    .replace(/\r?\n/g, ' ')
    .replace(/[ \t]+/g, ' ')
}

interface ContextoHtml {
  enNegrita: boolean
  enListaItem: boolean
  nivelLista: number
}

function convertirHijosHtml(padre: Node, ctx: ContextoHtml): string {
  let resultado = ''
  padre.childNodes.forEach((hijo) => {
    resultado += convertirNodoHtml(hijo, ctx)
  })
  return resultado
}

function convertirListaHtml(el: Element, ordenada: boolean, ctx: ContextoHtml): string {
  const lineas: string[] = []
  let indice = 1

  el.childNodes.forEach((hijo) => {
    if (hijo.nodeType !== Node.ELEMENT_NODE) return
    const hijoEl = hijo as Element
    const tag = hijoEl.tagName.toUpperCase()

    if (tag === 'LI') {
      const textoItem = convertirItemListaHtml(hijoEl, ordenada ? `${indice}. ` : '- ', ctx)
      if (textoItem) {
        lineas.push(textoItem)
        indice += 1
      }
    } else if (tag === 'UL' || tag === 'OL') {
      const sublista = convertirListaHtml(hijoEl, tag === 'OL', {
        ...ctx,
        nivelLista: ctx.nivelLista + 1,
      }).trim()
      if (sublista) lineas.push(sublista)
    }
  })

  if (lineas.length === 0) return ''
  const contenido = lineas.join('\n')
  return ctx.enListaItem ? `\n${contenido}` : `\n\n${contenido}\n\n`
}

function convertirItemListaHtml(el: Element, prefijo: string, ctx: ContextoHtml): string {
  const partesInline: string[] = []
  const sublistas: string[] = []

  el.childNodes.forEach((hijo) => {
    if (hijo.nodeType === Node.ELEMENT_NODE) {
      const hijoEl = hijo as Element
      const tag = hijoEl.tagName.toUpperCase()
      if (tag === 'UL' || tag === 'OL') {
        const sub = convertirListaHtml(hijoEl, tag === 'OL', {
          ...ctx,
          enListaItem: true,
          nivelLista: ctx.nivelLista + 1,
        }).trim()
        if (sub) sublistas.push(sub)
        return
      }
    }
    partesInline.push(
      convertirNodoHtml(hijo, {
        ...ctx,
        enListaItem: true,
      })
    )
  })

  const textoPrincipal = partesInline
    .join('')
    .replace(/\n+/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim()
    .replace(REGEX_LIMPIAR_VINETA_LI, '')

  const sangria = ctx.nivelLista > 0 ? '  '.repeat(ctx.nivelLista) : ''
  const lineaPrincipal = textoPrincipal ? `${sangria}${prefijo}${textoPrincipal}` : ''

  if (lineaPrincipal && sublistas.length > 0) {
    return `${lineaPrincipal}\n${sublistas.join('\n')}`
  }
  return lineaPrincipal || sublistas.join('\n')
}

function convertirNodoHtml(nodo: Node, ctx: ContextoHtml): string {
  if (nodo.nodeType === Node.TEXT_NODE) {
    return limpiarTextoNodo(nodo.textContent ?? '')
  }
  if (nodo.nodeType !== Node.ELEMENT_NODE) {
    return ''
  }

  const el = nodo as Element
  const tag = el.tagName.toUpperCase()

  if (ETIQUETAS_IGNORADAS.has(tag)) return ''
  if (tag === 'BR') return '\n'
  if (tag === 'HR') return '\n\n'

  if (tag === 'UL' || tag === 'OL') {
    return convertirListaHtml(el, tag === 'OL', ctx)
  }

  if (tag === 'LI') {
    const item = convertirItemListaHtml(el, '- ', ctx)
    return item ? `\n${item}\n` : ''
  }

  const marcaNegrita = !ctx.enNegrita && esElementoNegrita(el)
  const nuevoCtx: ContextoHtml = {
    ...ctx,
    enNegrita: ctx.enNegrita || marcaNegrita,
  }

  let contenido = convertirHijosHtml(el, nuevoCtx)
  if (!contenido.trim()) {
    return contenido.includes(' ') ? ' ' : ''
  }

  if (ETIQUETAS_ENCABEZADO.has(tag)) {
    const limpio = contenido.trim()
    const textoTitulo = ctx.enNegrita ? limpio : `**${limpio.replace(/\*\*/g, '')}**`
    return ctx.enListaItem ? `${textoTitulo} ` : `\n\n${textoTitulo}\n\n`
  }

  if (marcaNegrita) {
    contenido = envolverNegrita(contenido)
  }

  if (ETIQUETAS_BLOQUE.has(tag)) {
    const limpio = contenido.trim()
    if (!limpio) return ''
    if (ctx.enListaItem) {
      return `${limpio} `
    }
    // Soporte para listas pegadas desde Word como <p class="MsoListParagraph">· texto</p>
    const normalizadoWord = limpio.replace(/^[•·◦▪‣]\s+/, '- ')
    return `\n\n${normalizadoWord}\n\n`
  }

  return contenido
}

/**
 * Normaliza viñetas Unicode comunes (•, ◦, ▪, etc.) al formato `- ` editable.
 */
export function normalizarTextoPlanoPegado(texto: string): string {
  return texto
    .replace(/\r\n?/g, '\n')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((linea) => linea.replace(/^[ \t]*[•◦▪‣·][ \t]+/, '- ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Convierte HTML del portapapeles (ChatGPT, Word, Docs, web) a texto limpio con
 * ítems (`- ` / `1. `) y negritas (`**texto**`). Debe ejecutarse en el navegador.
 */
export function htmlAPasteDescripcion(html: string): string {
  if (typeof DOMParser === 'undefined' || !html.trim()) return ''

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const bruto = convertirHijosHtml(doc.body, {
    enNegrita: false,
    enListaItem: false,
    nivelLista: 0,
  })

  return bruto
    .split('\n')
    .map((linea) => {
      const sinFin = linea.replace(/[ \t]+$/g, '')
      return /^[ \t]*(?:[-*]|\d+\.)[ \t]/.test(sinFin)
        ? sinFin
        : sinFin.replace(/^[ \t]+/, '')
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Parsea la descripción guardada en bloques de párrafos y listas para renderizar en React.
 */
export function parsearBloquesDescripcion(texto: string): BloqueDescripcion[] {
  const normalizado = texto.replace(/\r\n?/g, '\n').trim()
  if (!normalizado) return []

  const lineas = normalizado.split('\n')
  const bloques: BloqueDescripcion[] = []

  let parrafoActual: string[] = []
  let listaUlActual: string[] = []
  let listaOlActual: string[] = []

  function vaciarParrafo() {
    if (parrafoActual.length > 0) {
      bloques.push({ tipo: 'parrafo', lineas: parrafoActual })
      parrafoActual = []
    }
  }

  function vaciarListas() {
    if (listaUlActual.length > 0) {
      bloques.push({ tipo: 'lista-ul', items: listaUlActual })
      listaUlActual = []
    }
    if (listaOlActual.length > 0) {
      bloques.push({ tipo: 'lista-ol', items: listaOlActual })
      listaOlActual = []
    }
  }

  for (const lineaCruda of lineas) {
    const linea = lineaCruda.trim()

    if (!linea) {
      vaciarParrafo()
      vaciarListas()
      continue
    }

    const matchUl = linea.match(REGEX_VINETA_INICIO)
    if (matchUl) {
      vaciarParrafo()
      if (listaOlActual.length > 0) vaciarListas()
      listaUlActual.push(matchUl[1].trim())
      continue
    }

    const matchOl = linea.match(REGEX_NUMERADA_INICIO)
    if (matchOl) {
      vaciarParrafo()
      if (listaUlActual.length > 0) vaciarListas()
      listaOlActual.push(matchOl[1].trim())
      continue
    }

    vaciarListas()
    parrafoActual.push(linea)
  }

  vaciarParrafo()
  vaciarListas()

  return bloques
}

/**
 * Divide una línea en segmentos planos y en **negrita** sin usar HTML crudo.
 */
export function parsearInlineNegrita(texto: string): SegmentoInline[] {
  const segmentos: SegmentoInline[] = []
  const regex = /\*\*([^*\n]+?)\*\*/g
  let ultimoIndice = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(texto)) !== null) {
    if (match.index > ultimoIndice) {
      segmentos.push({ texto: texto.slice(ultimoIndice, match.index), negrita: false })
    }
    segmentos.push({ texto: match[1], negrita: true })
    ultimoIndice = regex.lastIndex
  }

  if (ultimoIndice < texto.length) {
    segmentos.push({ texto: texto.slice(ultimoIndice), negrita: false })
  }

  return segmentos.length > 0 ? segmentos : [{ texto, negrita: false }]
}

/**
 * Devuelve la descripción en texto plano limpio (para meta tags SEO).
 */
export function textoPlanoDescripcion(texto: string): string {
  return texto
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((linea) => linea.trim().replace(/^(?:[-*•◦▪‣·]|\d+[.)])\s+/, ''))
    .filter(Boolean)
    .join(' ')
    .replace(/\*\*([^*\n]+?)\*\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}
