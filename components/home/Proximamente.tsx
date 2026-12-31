import { ProductCarousel } from '@/components/product/ProductCarousel'
import { generarLinkAvisoWhatsApp } from '@/lib/whatsapp'
import { ProximoCard, type ProximoData } from './ProximoCard'
import { ProximamenteTeaser, type ProximamenteTeaserData } from './ProximamenteTeaser'
import { RevealGroup, RevealItem, ScrollReveal } from './ScrollReveal'

interface Props {
  items: ProximoData[]
  /** Card fija con video o imagen. Si es null, se muestran solo los productos. */
  teaser: ProximamenteTeaserData | null
}

export function Proximamente({ items, teaser }: Props) {
  // Sin productos activos la sección no se muestra
  if (items.length === 0) return null

  const maxCardsAnimadas = teaser ? 3 : 4

  return (
    <section
      id="proximamente"
      aria-label="Próximamente"
      className="mx-auto w-full max-w-7xl scroll-mt-16 px-4 py-10 sm:py-16"
    >
      <ScrollReveal variant="fade-up-sm">
        <h2 className="mb-5 font-heading text-xl font-bold uppercase leading-none sm:mb-8 sm:text-3xl md:text-4xl">
          Próximamente
        </h2>
      </ScrollReveal>

      <RevealGroup>
        <ProductCarousel
          label="Productos próximos a ingresar"
          lead={
            teaser ? (
              <RevealItem
                variant="fade-up"
                delay={0}
                className="flex w-full flex-1 flex-col"
              >
                <ProximamenteTeaser {...teaser} />
              </RevealItem>
            ) : undefined
          }
        >
          {items.map((item, i) => {
            const card = (
              <ProximoCard
                key={item.id}
                item={item}
                href={generarLinkAvisoWhatsApp(item.nombre, item.marca)}
              />
            )
            return i < maxCardsAnimadas ? (
              <RevealItem
                key={item.id}
                variant="fade-up"
                delay={(teaser ? i + 1 : i) * 70}
                className="flex h-full w-full"
              >
                {card}
              </RevealItem>
            ) : (
              card
            )
          })}
        </ProductCarousel>
      </RevealGroup>
    </section>
  )
}
