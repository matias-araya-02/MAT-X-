export default function FavoritosLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando favoritos"
      className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:py-12"
    >
      <div className="mb-6 flex items-center gap-3 sm:mb-8">
        <span aria-hidden className="h-px w-6 bg-primary" />
        <div className="skeleton-shimmer h-7 w-36" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="skeleton-shimmer aspect-[3/4] border border-primary/10"
          />
        ))}
      </div>
    </div>
  )
}
