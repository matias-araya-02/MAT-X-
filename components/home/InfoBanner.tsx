'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import Image from 'next/image'
import {
  BadgePercent,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from 'lucide-react'

export interface InfoBannerData {
  imagenUrl: string | null
  overlay: number
  altura: number
  anchoCompleto: boolean
  marquee: boolean
  texto: string | null
}

interface Props {
  banner: InfoBannerData | null
}

/* ---------- Constantes de la animación ---------- */

const DURACION_MS = 5000 // tiempo que se muestra cada mensaje
const DURACION_PUNTOS_MS = 1200 // entrada con puntos (escritorio)
const DURACION_CLIP_MS = 900 // entrada con barrido diagonal (táctil)
const COLOR_INICIO = [221, 214, 254] // lavanda claro: el punto arranca así y termina en el color de la letra
const DISPERSION = 10 // px desde donde "vuelan" los puntos hasta su lugar (0 = aparecen quietos)
const COBERTURA_MIN = 0.38 // parte de la celda (0-1) que debe cubrir la letra para tener punto
const SEMILLA = 82706 // azar determinista: misma animación en cada reproducción

type Modo = 'dots' | 'clip' | 'static'

const duracionDe = (modo: Modo) =>
  modo === 'dots' ? DURACION_PUNTOS_MS : DURACION_CLIP_MS

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))

// power1.inOut
const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)

function mulberry32(semilla: number) {
  let a = semilla
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Elige el ícono según palabras clave (el orden importa: "100% originales" no debe caer en descuento)
function iconoPara(frase: string): LucideIcon {
  const t = frase.toLowerCase()
  if (/(original|garant[ií]a|oficial)/.test(t)) return ShieldCheck
  if (/(env[ií]o|entrega|despacho)/.test(t)) return Truck
  if (/(transferencia|off|descuento|%)/.test(t)) return BadgePercent
  if (/(cuota|tarjeta|pago)/.test(t)) return CreditCard
  if (/(whatsapp|consult)/.test(t)) return MessageCircle
  return Sparkles
}

// Escritorio: puntos. Táctil: barrido diagonal. "Reducir movimiento": texto directo.
// Se detecta por capacidad del dispositivo, no por user-agent.
function useModoAnimacion(): Modo {
  const [modo, setModo] = useState<Modo>('static')

  useEffect(() => {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)')
    const tactil = window.matchMedia('(hover: none) and (pointer: coarse)')
    const calcular = () =>
  setModo(tactil.matches ? 'clip' : 'dots')

    calcular()
    reducido.addEventListener('change', calcular)
    tactil.addEventListener('change', calcular)
    return () => {
      reducido.removeEventListener('change', calcular)
      tactil.removeEventListener('change', calcular)
    }
  }, [])

  return modo
}

/* ---------- Texto con "10% OFF" destacado ---------- */

function TextoResaltado({ texto }: { texto: string }) {
  const trozos = texto.split(/(\d+\s?%\s?OFF)/i)

  return (
    <>
      {trozos.map((trozo, i) =>
        i % 2 === 1 ? (
          <span
            key={i}
            data-dot-color="#FFFFFF"
            className="mx-1 bg-white px-2 py-0.5 text-primary"
          >
            {trozo}
          </span>
        ) : (
          <span key={i}>{trozo}</span>
        )
      )}
    </>
  )
}

// Ícono + texto (marquee y entrada animada)
function Frase({ texto }: { texto: string }) {
  const Icono = iconoPara(texto)

  return (
    <span className="inline-flex items-center gap-2.5 md:gap-3">
      <Icono
        size={18}
        strokeWidth={2.25}
        aria-hidden="true"
        className="shrink-0 text-white/90"
      />
      <span>
        <TextoResaltado texto={texto} />
      </span>
    </span>
  )
}

/* ---------- Puntos que se solidifican en letras ---------- */

interface Puntos {
  n: number
  x: Float32Array // posición final en el canvas (px reales de pantalla)
  y: Float32Array
  dx: Float32Array // desplazamiento inicial (px reales)
  dy: Float32Array
  bx: Float32Array // posición relativa a la caja del texto
  by: Float32Array
  fase: Float32Array
  r: Uint8Array
  g: Uint8Array
  b: Uint8Array
  paso: number // tamaño de la celda en px reales (entero)
  W: number
  H: number
  anchoC: number
  altoC: number
  dpr: number
}

function dibujarPuntos(
  canvas: HTMLCanvasElement | null,
  d: Puntos | null,
  p: number,
  q: number
) {
  if (!canvas || !d) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  // Se dibuja directo en px reales de pantalla: sin reescalado no hay borroneo
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)


  const llegada = p
  const frenteBase = -12 + q * (1.18 * d.W + 12)

  for (let i = 0; i < d.n; i++) {
    const arrival = clamp((llegada - d.fase[i]) / 0.18)
    if (arrival <= 0) continue

    // Los puntos desaparecen justo donde el texto real los reemplaza.
    // La opacidad sube rápido para que no se vean "lavados".
    const frente = frenteBase - 0.18 * d.W * (d.by[i] / d.H)
    const alpha = clamp(arrival * 5) * clamp((d.bx[i] - frente) / 4)
    if (alpha < 0.004) continue

    const mezcla = arrival
    const r = COLOR_INICIO[0] + (d.r[i] - COLOR_INICIO[0]) * mezcla
    const g = COLOR_INICIO[1] + (d.g[i] - COLOR_INICIO[1]) * mezcla
    const b = COLOR_INICIO[2] + (d.b[i] - COLOR_INICIO[2]) * mezcla

    // Cada punto viaja desde su posición dispersa hasta la final
    const falta = (1 - arrival) * (1 - arrival)
    const px = Math.round(d.x[i] + d.dx[i] * falta)
    const py = Math.round(d.y[i] + d.dy[i] * falta)

    // En vuelo el punto mide el doble; al llegar queda del tamaño exacto de la celda
    const lado = Math.round(d.paso * (1 + falta))

    ctx.globalAlpha = alpha
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`
    ctx.fillRect(px, py, lado, lado)
  }

  ctx.globalAlpha = 1
}

interface MensajeProps {
  texto: string
  active: boolean // es el mensaje que corresponde mostrar
  running: boolean // además, el banner está a la vista
  modo: Modo
}

function Mensaje({ texto, active, running, modo }: MensajeProps) {
  const liveRef = useRef<HTMLSpanElement>(null)
  const ghostRef = useRef<HTMLSpanElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const puntosRef = useRef<Puntos | null>(null)
  const tRef = useRef(0) // milisegundos de animación transcurridos

  // Pinta un cuadro: recorte diagonal del texto real + puntos (en escritorio)
  const pintar = useCallback(
    (t: number) => {
      const live = liveRef.current
      if (!live) return

      if (modo === 'static') {
        live.style.clipPath = 'none'
        if (ghostRef.current) ghostRef.current.style.opacity = '0'
        return
      }

      const p = easeInOut(clamp(t))
      // Una sola pasada: con puntos, el texto real va apareciendo apenas detrás de ellos,
      // a medida que llegan; en táctil el barrido ocupa todo el tiempo
      const q = modo === 'dots' ? clamp((p - 0.22) / 0.72) : p

      live.style.clipPath =
        q >= 1
          ? 'none'
          : `polygon(0% -15%, ${118 * q}% -15%, ${118 * q - 18}% 115%, 0% 115%)`
      if (ghostRef.current) ghostRef.current.style.opacity = q >= 1 ? '0' : '0.3'

      if (modo === 'dots') dibujarPuntos(canvasRef.current, puntosRef.current, p, q)
    },
    [modo]
  )

  // Mide el ícono y cada letra del texto real y los convierte en una grilla de puntos
  const construir = useCallback(() => {
    const live = liveRef.current
    const canvas = canvasRef.current
    if (modo !== 'dots' || !live || !canvas) return

    const caja = live.getBoundingClientRect()
    const W = caja.width
    const H = caja.height
    if (W < 2 || H < 2) return

    // Se usa la densidad real de la pantalla (forzar 2x obligaba al navegador a reescalar)
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const SUB = 4 // submuestras por px real, para calcular cuánto cubre cada letra
    const esc = dpr * SUB
    // Celda en px reales y entera: todos los puntos miden exactamente lo mismo.
    // 1 px en pantallas al 100%, 2 px en retina: si es más grande, las letras se deforman
    const paso = Math.max(1, Math.floor(dpr))
    const margen = DISPERSION + 4
    // El canvas arranca justo en un px real de pantalla (si queda en medio, se ve borroso)
    const padX = margen + (((caja.left - margen) * dpr) % 1) / dpr
    const padY = margen + (((caja.top - margen) * dpr) % 1) / dpr
    const cols = Math.ceil(((W + padX + margen) * dpr) / paso)
    const filas = Math.ceil(((H + padY + margen) * dpr) / paso)
    const anchoPx = cols * paso
    const altoPx = filas * paso
    const anchoC = anchoPx / dpr
    const altoC = altoPx / dpr

    const off = document.createElement('canvas')
    off.width = anchoPx * SUB
    off.height = altoPx * SUB
    const octx = off.getContext('2d', { willReadFrequently: true })
    if (!octx) return
    octx.scale(esc, esc)
    octx.textBaseline = 'alphabetic'

    // Cada glifo se mide con Range: respeta peso, tamaño, espaciado y línea base reales
    const rango = document.createRange()
    const walker = document.createTreeWalker(live, NodeFilter.SHOW_TEXT)
    let nodo: Node | null = walker.nextNode()
    while (nodo) {
      const textoNodo = nodo.textContent ?? ''
      const padre = nodo.parentElement

      if (padre && textoNodo.trim()) {
        const cs = getComputedStyle(padre)
        octx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
        octx.fillStyle =
          padre.closest<HTMLElement>('[data-dot-color]')?.dataset.dotColor ?? cs.color
        const mayusculas = cs.textTransform === 'uppercase'

        for (let i = 0; i < textoNodo.length; i++) {
          const letra = textoNodo[i]
          if (/\s/.test(letra)) continue

          rango.setStart(nodo, i)
          rango.setEnd(nodo, i + 1)
          const r = rango.getBoundingClientRect()
          if (!r.width) continue

          const glifo = mayusculas ? letra.toUpperCase() : letra
          const ascenso =
            octx.measureText(glifo).fontBoundingBoxAscent ??
            parseFloat(cs.fontSize) * 0.8
          octx.fillText(
            glifo,
            r.left - caja.left + padX,
            r.top - caja.top + padY + ascenso
          )
        }
      }
      nodo = walker.nextNode()
    }

    // Texto: se conservan las celdas que la letra cubre lo suficiente
    const datos = octx.getImageData(0, 0, off.width, off.height).data
    const bloque = paso * SUB
    const celdas = new Map<number, [number, number, number]>() // índice -> color

    for (let gy = 0; gy < filas; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        let suma = 0
        let mejor = 0
        let mejorIdx = 0
        for (let sy = 0; sy < bloque; sy++) {
          let idx = ((gy * bloque + sy) * off.width + gx * bloque) * 4
          for (let sx = 0; sx < bloque; sx++, idx += 4) {
            const a = datos[idx + 3]
            suma += a
            if (a > mejor) {
              mejor = a
              mejorIdx = idx
            }
          }
        }
        if (suma / (bloque * bloque * 255) < COBERTURA_MIN) continue
        celdas.set(gy * cols + gx, [
          datos[mejorIdx],
          datos[mejorIdx + 1],
          datos[mejorIdx + 2],
        ])
      }
    }

    // Ícono: se recorren los trazos del SVG y se marca un punto por cada celda que pisan
    live.querySelectorAll('svg').forEach((svg) => {
      const cajaSvg = svg.getBoundingClientRect()
      const escala = cajaSvg.width / (svg.viewBox.baseVal.width || 24)
      const rgb: [number, number, number] = [255, 255, 255]
      // Grosor del trazo en celdas (lucide usa 2.25 sobre un viewBox de 24)
      const grosor = Math.max(1, Math.round((2.25 * escala * dpr) / paso))

      svg
        .querySelectorAll<SVGGeometryElement>(
          'path, circle, ellipse, rect, line, polyline, polygon'
        )
        .forEach((forma) => {
          const largo = forma.getTotalLength()
          const tramos = Math.max(1, Math.ceil((largo * escala * dpr * 2) / paso))
          for (let i = 0; i <= tramos; i++) {
            const pt = forma.getPointAtLength((largo * i) / tramos)
            const cx = (cajaSvg.left - caja.left + padX + pt.x * escala) * dpr
            const cy = (cajaSvg.top - caja.top + padY + pt.y * escala) * dpr
            const gx0 = Math.round(cx / paso - grosor / 2)
            const gy0 = Math.round(cy / paso - grosor / 2)
            for (let j = 0; j < grosor * grosor; j++) {
              const gx = gx0 + (j % grosor)
              const gy = gy0 + Math.floor(j / grosor)
              if (gx < 0 || gy < 0 || gx >= cols || gy >= filas) continue
              celdas.set(gy * cols + gx, rgb)
            }
          }
        })
    })

    const max = celdas.size
    const x = new Float32Array(max)
    const y = new Float32Array(max)
    const dxA = new Float32Array(max)
    const dyA = new Float32Array(max)
    const bxA = new Float32Array(max)
    const byA = new Float32Array(max)
    const fase = new Float32Array(max)
    const rA = new Uint8Array(max)
    const gA = new Uint8Array(max)
    const bA = new Uint8Array(max)

    const azar = mulberry32(SEMILLA)
    let n = 0

    celdas.forEach(([r, g, b], clave) => {
      const gx = clave % cols
      const gy = Math.floor(clave / cols)
      const bx = ((gx + 0.5) * paso) / dpr - padX
      const by = ((gy + 0.5) * paso) / dpr - padY
      const angulo = azar() * Math.PI * 2
      const radio = (0.35 + 0.65 * azar()) * DISPERSION * dpr

      x[n] = gx * paso
      y[n] = gy * paso
      dxA[n] = Math.cos(angulo) * radio
      dyA[n] = Math.sin(angulo) * radio
      bxA[n] = bx
      byA[n] = by
      fase[n] = ((bx + 0.18 * W * (by / H)) / (1.18 * W)) * 0.72 + 0.1 * azar()
      rA[n] = r
      gA[n] = g
      bA[n] = b
      n++
    })

    canvas.width = anchoPx
    canvas.height = altoPx
    canvas.style.width = `${anchoC}px`
    canvas.style.height = `${altoC}px`
    canvas.style.left = `${-padX}px`
    canvas.style.top = `${-padY}px`

    puntosRef.current = {
      n,
      x,
      y,
      dx: dxA,
      dy: dyA,
      bx: bxA,
      by: byA,
      fase,
      r: rA,
      g: gA,
      b: bA,
      paso,
      W,
      H,
      anchoC,
      altoC,
      dpr,
    }

    // Se redibuja en el progreso actual: reconstruir no reinicia la animación
    pintar(clamp(tRef.current / duracionDe(modo)))
  }, [modo, pintar])

  // Reconstruye al terminar de cargar la fuente y cuando cambia el tamaño real del texto
  useEffect(() => {
    if (modo !== 'dots') return
    const live = liveRef.current
    if (!live) return

    let vivo = true
    let raf = 0
    const reconstruir = () => {
      if (!vivo) return
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(construir)
    }

    reconstruir()
    document.fonts?.ready.then(reconstruir)
    document.fonts?.addEventListener('loadingdone', reconstruir)
    const ro = new ResizeObserver(reconstruir)
    ro.observe(live)
    // También si cambia la posición o el zoom sin que cambie el tamaño del texto
    window.addEventListener('resize', reconstruir)

    return () => {
      vivo = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', reconstruir)
      document.fonts?.removeEventListener('loadingdone', reconstruir)
    }
  }, [modo, construir])

  // Al pasar a ser el mensaje activo, la entrada arranca de cero
  useEffect(() => {
    if (active) tRef.current = 0
    pintar(clamp(tRef.current / duracionDe(modo)))
  }, [active, modo, pintar])

  // Reloj de la entrada: solo corre si es el mensaje activo y el banner está a la vista
  useEffect(() => {
    if (!running || modo === 'static') return

    const dur = duracionDe(modo)
    if (tRef.current >= dur) {
      pintar(1)
      return
    }

    let raf = 0
    let ultimo = performance.now()
    const tick = (ahora: number) => {
      const dt = Math.min(ahora - ultimo, 64) // si la pestaña estuvo oculta, retoma sin saltos
      ultimo = ahora
      tRef.current = Math.min(dur, tRef.current + dt)
      pintar(tRef.current / dur)
      if (tRef.current < dur) raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, modo, pintar])

  return (
    <span className="relative inline-block">
      {/* Un solo texto accesible: sin anuncios letra por letra */}
      <span className="sr-only">{texto}</span>

      {/* Táctil: fantasma tenue debajo del barrido */}
      {modo === 'clip' && (
        <span
          ref={ghostRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
        >
          <Frase texto={texto} />
        </span>
      )}

      {/* Ícono + texto reales: es lo que queda al final */}
      <span ref={liveRef} aria-hidden="true" className="relative block">
        <Frase texto={texto} />
      </span>

      {/* Puntos (solo escritorio) */}
      {modo === 'dots' && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute max-w-none"
        />
      )}
    </span>
  )
}

/* ---------- Banner ---------- */

export function InfoBanner({ banner }: Props) {
  const [indice, setIndice] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [visible, setVisible] = useState(false)
  const modo = useModoAnimacion()
  const reducido = modo === 'static'

  const seccionRef = useRef<HTMLElement>(null)
  const progresoRef = useRef(0)
  const barraRef = useRef<HTMLDivElement>(null)
  const toqueX = useRef<number | null>(null)

  const texto = banner?.texto ?? null
  const hayBanner = Boolean(banner)
  const partes = useMemo(
    () =>
      texto
        ? texto
            .split('|')
            .map((t) => t.trim())
            .filter(Boolean)
        : [],
    [texto]
  )
  const total = partes.length
  const modoSlider = hayBanner && !banner?.marquee && total > 1
  const activo = total > 0 ? Math.min(indice, total - 1) : 0

  function ir(n: number) {
    if (total === 0) return
    setIndice(((n % total) + total) % total)
    progresoRef.current = 0
    barraRef.current?.style.setProperty('transform', 'scaleX(0)')
  }

  // El banner solo anima cuando está a la vista (la primera entrada arranca al llegar a él)
  useEffect(() => {
    const el = seccionRef.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entrada]) => setVisible(entrada.isIntersecting),
      { threshold: 0.15 }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [hayBanner])

  // Avance automático: la barra de progreso y el cambio comparten el mismo reloj
  useEffect(() => {
    if (!modoSlider || pausado || reducido || !visible) return

    let raf = 0
    let ultimo = performance.now()

    const tick = (ahora: number) => {
      const dt = Math.min(ahora - ultimo, 100)
      ultimo = ahora
      progresoRef.current += dt / DURACION_MS

      if (progresoRef.current >= 1) {
        progresoRef.current = 0
        setIndice((i) => (i + 1) % total)
      }

      barraRef.current?.style.setProperty(
        'transform',
        `scaleX(${progresoRef.current})`
      )
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [modoSlider, pausado, reducido, visible, total])

  if (!banner) return null

  const { imagenUrl, overlay, altura, anchoCompleto, marquee } = banner

  // Repite los mensajes en marquee para que no queden huecos al deslizarse
  const itemsMarquee = total > 0 ? [...partes, ...partes, ...partes, ...partes] : []

  const botonFlecha =
    'absolute top-1/2 z-20 grid h-8 w-8 -translate-y-1/2 place-items-center border border-white/30 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white md:h-9 md:w-9'

  const seccion = (
    <section
      ref={seccionRef}
      aria-label="Información destacada"
      className={`relative flex h-[calc(var(--alto)*0.85)] w-full items-center overflow-hidden md:h-[var(--alto)] ${
        imagenUrl
          ? 'bg-zinc-900'
          : 'bg-[linear-gradient(100deg,#5B21B6_0%,#7C3AED_50%,#8B5CF6_100%)]'
      }`}
      style={{ '--alto': `${altura}px` } as CSSProperties}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={(e) => {
        if (e.target.matches(':focus-visible')) setPausado(true)
      }}
      onBlur={() => setPausado(false)}
      onTouchStart={(e) => {
        toqueX.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (!modoSlider || toqueX.current === null) return
        const dx = e.changedTouches[0].clientX - toqueX.current
        toqueX.current = null
        if (Math.abs(dx) > 40) ir(dx < 0 ? activo + 1 : activo - 1)
      }}
    >
      {imagenUrl && (
        <Image
          src={imagenUrl}
          alt=""
          fill
          sizes={anchoCompleto ? '100vw' : '(min-width: 1280px) 1280px, 100vw'}
          className="object-cover"
        />
      )}

      {/* Capa oscura sobre el fondo */}
      {imagenUrl && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-black"
          style={{ opacity: overlay / 100 }}
        />
      )}

      {/* Patrón de puntos tenue (solo cuando no hay imagen de fondo) */}
      {!imagenUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.14)_1px,transparent_1px)] bg-[size:20px_20px] [-webkit-mask-image:linear-gradient(90deg,transparent,black_30%,black_70%,transparent)] [mask-image:linear-gradient(90deg,transparent,black_30%,black_70%,transparent)]"
        />
      )}

      {/* Marquee (modo en movimiento) */}
      {total > 0 && marquee && (
        <div className="relative z-10 w-full overflow-hidden">
          <div className="flex whitespace-nowrap animate-marquee">
            <div className="flex items-center font-mono text-xs font-bold uppercase tracking-widest text-white md:text-sm">
              {itemsMarquee.map((frase, i) => (
                <span key={i} className="flex items-center">
                  <Frase texto={frase} />
                  <span className="mx-6 inline-block h-1.5 w-1.5 bg-white" aria-hidden="true" />
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Una sola frase: fija y centrada (con la misma entrada de puntos) */}
      {total === 1 && !marquee && (
        <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center font-mono text-sm font-bold uppercase leading-snug tracking-widest text-white md:text-lg">
          <Mensaje texto={partes[0]} active running={visible} modo={modo} />
        </div>
      )}

      {/* Carrusel: un mensaje por vez */}
      {modoSlider && (
        <>
          <div
            className="relative z-10 h-full w-full"
            role="group"
            aria-roledescription="carrusel"
            aria-label="Mensajes destacados"
            aria-live={pausado ? 'polite' : 'off'}
          >
            {partes.map((frase, i) => (
              <div
                key={`${i}-${frase}`}
                aria-hidden={i !== activo}
                className={`absolute inset-0 flex items-center justify-center px-14 text-center font-mono text-sm font-bold uppercase leading-snug tracking-widest text-white transition-opacity ease-out motion-reduce:transition-none md:px-20 md:text-lg ${
                  i === activo
                    ? 'pointer-events-auto opacity-100 duration-150'
                    : 'pointer-events-none opacity-0 duration-300'
                }`}
              >
                <Mensaje
                  texto={frase}
                  active={i === activo}
                  running={i === activo && visible}
                  modo={modo}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => ir(activo - 1)}
            aria-label="Mensaje anterior"
            className={`${botonFlecha} left-3 md:left-4`}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => ir(activo + 1)}
            aria-label="Mensaje siguiente"
            className={`${botonFlecha} right-3 md:right-4`}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>

          {/* Puntos */}
          <div className="absolute bottom-2.5 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-1.5 md:flex">
            {partes.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ir al mensaje ${i + 1}`}
                aria-current={i === activo}
                className={`h-1.5 transition-all duration-300 ${
                  i === activo ? 'w-5 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )

  if (anchoCompleto) return <div className="py-8">{seccion}</div>
  return <div className="mx-auto w-full max-w-7xl px-4 py-8">{seccion}</div>
}