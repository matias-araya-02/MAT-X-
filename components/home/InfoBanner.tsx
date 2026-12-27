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
import { parsearTextoResaltado } from '@/lib/banner-highlight'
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
const DURACION_DECODIFICADO_MS = 1100 // cuánto tarda en "descifrarse" cada mensaje
const CARACTERES = '01#%$&@<>/\\[]{}=+*?!ABCDEFGHJKLMNPRSTUVWXYZ' // símbolos que se ven mientras descifra
const CAMBIO_CARACTER_MS = 55 // cada cuánto cambia el símbolo de una letra sin resolver
// true:  respeta "reducir movimiento" del sistema (el texto aparece directo). Recomendado en producción.
// false: siempre anima, aunque el sistema tenga ese ajuste (útil para probar).
const RESPETAR_MOVIMIENTO_REDUCIDO = false
const SEMILLA = 82706 // azar determinista: mismo orden de resolución en cada reproducción

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))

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

/* ---------- Texto con fragmentos destacados ---------- */

function TextoResaltado({ texto }: { texto: string }) {
  const segmentos = parsearTextoResaltado(texto)

  return (
    <>
      {segmentos.map((seg, i) =>
        seg.resaltado ? (
          <span
            key={i}
            className="mx-0.5 bg-white px-1.5 py-0.5 text-primary md:mx-1 md:px-2"
          >
            {seg.texto}
          </span>
        ) : (
          <span key={i}>{seg.texto}</span>
        )
      )}
    </>
  )
}

// Ícono + texto (marquee)
function Frase({ texto }: { texto: string }) {
  const Icono = iconoPara(texto)

  return (
    <span className="inline-flex items-center gap-2 md:gap-3">
      <Icono
        size={18}
        strokeWidth={2.25}
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0 text-white/90 sm:h-4 sm:w-4 md:h-[18px] md:w-[18px]"
      />
      <span>
        <TextoResaltado texto={texto} />
      </span>
    </span>
  )
}

/* ---------- Texto que se descifra letra por letra ---------- */

// Cada letra ocupa su lugar real desde el principio (la que no está resuelta se oculta
// y se dibuja un símbolo encima), así que el texto nunca se mueve ni cambia de ancho.
function TextoDescifrable({ texto }: { texto: string }) {
  const segmentos = parsearTextoResaltado(texto)

  return (
    <>
      {segmentos.map((seg, i) => {
        const palabras = seg.texto.split(/(\s+)/)
        const contenido = palabras.map((palabra, j) =>
          /^\s*$/.test(palabra) ? (
            palabra
          ) : (
            <span key={j} className="whitespace-nowrap">
              {Array.from(palabra).map((letra, k) => (
                <span key={k} data-letra className="relative inline-block">
                  <span data-real>{letra}</span>
                  <span
                    data-simbolo
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 text-center"
                  />
                </span>
              ))}
            </span>
          )
        )

        return seg.resaltado ? (
          <span key={i} className="mx-0.5 bg-white px-1.5 py-0.5 text-primary md:mx-1 md:px-2">
            {contenido}
          </span>
        ) : (
          <span key={i}>{contenido}</span>
        )
      })}
    </>
  )
}

interface MensajeProps {
  texto: string
  active: boolean // es el mensaje que corresponde mostrar
  running: boolean // además, el banner está a la vista
}

function Mensaje({ texto, active, running }: MensajeProps) {
  const Icono = iconoPara(texto)

  const contenedorRef = useRef<HTMLSpanElement>(null)
  const iconoRef = useRef<HTMLSpanElement>(null)
  const tRef = useRef(0) // milisegundos de animación transcurridos
  const reducidoRef = useRef(false)

  // Cuándo se resuelve cada letra (0-1 del tiempo total): de izquierda a derecha con algo de azar
  const momentos = useMemo(() => {
    const azar = mulberry32(SEMILLA)
    const n = Array.from(texto.replace(/\s/g, '')).length
    return Array.from({ length: n }, (_, i) =>
      clamp(0.12 + (i / Math.max(n - 1, 1)) * 0.68 + (azar() - 0.5) * 0.14, 0.1, 0.9)
    )
  }, [texto])

  // Pinta un cuadro según el tiempo transcurrido
  const pintar = useCallback(
    (ms: number) => {
      const cont = contenedorRef.current
      if (!cont) return

      const p = reducidoRef.current ? 1 : clamp(ms / DURACION_DECODIFICADO_MS)
      const cambio = Math.floor(ms / CAMBIO_CARACTER_MS)

      cont.querySelectorAll<HTMLElement>('[data-letra]').forEach((el, i) => {
        const real = el.firstElementChild as HTMLElement
        const simbolo = el.lastElementChild as HTMLElement
        const listo = p >= (momentos[i] ?? 0)

        real.style.visibility = listo ? 'visible' : 'hidden'
        if (listo || p <= 0) {
          simbolo.textContent = ''
        } else {
          // El símbolo cambia a intervalos fijos, no en cada cuadro: se lee mejor
          const idx = (cambio * 7 + i * 13 + ((cambio * i) % 5)) % CARACTERES.length
          simbolo.textContent = CARACTERES[idx]
        }
      })

      // El ícono parpadea como un letrero que se enciende
      if (iconoRef.current) {
        iconoRef.current.style.opacity =
          p >= 1 ? '1' : p < 0.1 ? '0' : p < 0.18 ? '1' : p < 0.24 ? '0.15' : p < 0.3 ? '1' : p < 0.34 ? '0.3' : '1'
      }
    },
    [momentos]
  )

  // "Reducir movimiento": el texto aparece directo
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const actualizar = () => {
      reducidoRef.current = RESPETAR_MOVIMIENTO_REDUCIDO && mq.matches
      pintar(tRef.current)
    }
    actualizar()
    mq.addEventListener('change', actualizar)
    return () => mq.removeEventListener('change', actualizar)
  }, [pintar])

  // Al pasar a ser el mensaje activo, la entrada arranca de cero
  useEffect(() => {
    if (active) tRef.current = 0
    pintar(tRef.current)
  }, [active, pintar])

  // Reloj de la entrada: solo corre si es el mensaje activo y el banner está a la vista
  useEffect(() => {
    if (!running) return

    if (tRef.current >= DURACION_DECODIFICADO_MS) {
      pintar(DURACION_DECODIFICADO_MS)
      return
    }

    let raf = 0
    let ultimo = performance.now()
    const tick = (ahora: number) => {
      const dt = Math.min(ahora - ultimo, 64) // si la pestaña estuvo oculta, retoma sin saltos
      ultimo = ahora
      tRef.current = Math.min(DURACION_DECODIFICADO_MS, tRef.current + dt)
      pintar(tRef.current)
      if (tRef.current < DURACION_DECODIFICADO_MS) raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running, pintar])

  return (
    <span className="inline-flex items-center gap-2 md:gap-3">
      <span ref={iconoRef} aria-hidden="true" className="inline-flex shrink-0">
        <Icono
          size={18}
          strokeWidth={2.25}
          className="h-3.5 w-3.5 text-white/90 sm:h-4 sm:w-4 md:h-[18px] md:w-[18px]"
        />
      </span>

      <span className="relative inline-block">
        {/* Un solo texto accesible: sin anuncios letra por letra */}
        <span className="sr-only">{texto}</span>

        <span ref={contenedorRef} aria-hidden="true" className="block">
          <TextoDescifrable texto={texto} />
        </span>
      </span>
    </span>
  )
}

/* ---------- Banner ---------- */

export function InfoBanner({ banner }: Props) {
  const [indice, setIndice] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [visible, setVisible] = useState(false)

  const seccionRef = useRef<HTMLElement>(null)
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

  // Avance automático: cambia de mensaje a los 5 s (se reinicia al cambiar a mano o al pausar)
  useEffect(() => {
    if (!modoSlider || pausado || !visible) return
    const id = window.setTimeout(() => setIndice((i) => (i + 1) % total), DURACION_MS)
    return () => window.clearTimeout(id)
  }, [modoSlider, pausado, visible, total, activo])

  if (!banner) return null

  const { imagenUrl, overlay, altura, anchoCompleto, marquee } = banner

  // Repite los mensajes en marquee para que no queden huecos al deslizarse
  const itemsMarquee = total > 0 ? [...partes, ...partes, ...partes, ...partes] : []

  const botonFlecha =
    'absolute top-1/2 z-20 grid h-7 w-7 -translate-y-1/2 place-items-center border border-white/30 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white sm:h-8 sm:w-8 md:h-9 md:w-9'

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
            <div className="flex items-center font-mono text-[11px] font-bold uppercase tracking-wider text-white sm:text-xs sm:tracking-widest md:text-sm">
              {itemsMarquee.map((frase, i) => (
                <span key={i} className="flex items-center">
                  <Frase texto={frase} />
                  <span className="mx-4 inline-block h-1 w-1 bg-white sm:mx-6 sm:h-1.5 sm:w-1.5" aria-hidden="true" />
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Una sola frase: fija y centrada (con la misma entrada) */}
      {total === 1 && !marquee && (
        <div className="relative z-10 mx-auto w-full max-w-5xl px-4 text-center font-mono text-[11px] font-bold uppercase leading-snug tracking-wider text-white sm:text-xs sm:tracking-widest md:text-lg">
          <Mensaje texto={partes[0]} active running={visible} />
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
                className={`absolute inset-0 flex items-center justify-center px-11 text-center font-mono text-[11px] font-bold uppercase leading-snug tracking-wider text-white transition-opacity ease-out motion-reduce:transition-none sm:px-14 sm:text-xs sm:tracking-widest md:px-20 md:text-lg ${
                  i === activo
                    ? 'pointer-events-auto opacity-100 duration-150'
                    : 'pointer-events-none opacity-0 duration-300'
                }`}
              >
                <Mensaje
                  texto={frase}
                  active={i === activo}
                  running={i === activo && visible}
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => ir(activo - 1)}
            aria-label="Mensaje anterior"
            className={`${botonFlecha} left-2 sm:left-3 md:left-4`}
          >
            <ChevronLeft size={18} aria-hidden="true" className="h-4 w-4 md:h-[18px] md:w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => ir(activo + 1)}
            aria-label="Mensaje siguiente"
            className={`${botonFlecha} right-2 sm:right-3 md:right-4`}
          >
            <ChevronRight size={18} aria-hidden="true" className="h-4 w-4 md:h-[18px] md:w-[18px]" />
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

  if (anchoCompleto) return <div className="py-4 md:py-8">{seccion}</div>
  return <div className="mx-auto w-full max-w-7xl px-4 py-4 md:py-8">{seccion}</div>
}