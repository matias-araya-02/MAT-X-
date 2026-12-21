export default function ProductosLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando productos"
      className="mx-auto w-full max-w-7xl px-4 pb-12 pt-6 sm:py-12"
    >
      <div className="flex flex-col gap-6 sm:gap-8 lg:flex-row lg:items-start">
        {/* Mobile: botón filtros / Desktop: sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="skeleton-shimmer h-10 w-full border border-primary/20 lg:hidden" />

          <div className="hidden border border-primary/20 bg-white lg:block">
            <div className="h-7 bg-primary/80" />
            <div className="space-y-5 p-5">
              <div className="space-y-2.5 border-b border-primary/15 pb-4">
                <div className="skeleton-shimmer h-4 w-24" />
                <div className="skeleton-shimmer h-3.5 w-36" />
                <div className="skeleton-shimmer h-3.5 w-32" />
                <div className="skeleton-shimmer h-3.5 w-28" />
              </div>
              <div className="space-y-2.5 border-b border-primary/15 pb-4">
                <div className="skeleton-shimmer h-4 w-20" />
                <div className="skeleton-shimmer h-3.5 w-32" />
                <div className="skeleton-shimmer h-3.5 w-28" />
              </div>
              <div className="space-y-3">
                <div className="skeleton-shimmer h-4 w-16" />
                <div className="grid grid-cols-2 gap-2">
                  <div className="skeleton-shimmer h-8" />
                  <div className="skeleton-shimmer h-8" />
                </div>
                <div className="skeleton-shimmer h-8 w-full" />
              </div>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {/* Contador + selector de orden */}
          <div className="mb-6 flex items-center justify-between gap-3">
            <div className="skeleton-shimmer h-4 w-28" />
            <div className="skeleton-shimmer h-9 w-40" />
          </div>

          {/* Grilla de cards */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col border border-primary/20 bg-white"
              >
                <div className="skeleton-shimmer-accent h-6" />
                <div className="skeleton-shimmer aspect-square" />
                <div className="space-y-2.5 p-3 sm:p-4">
                  <div className="skeleton-shimmer h-3 w-16" />
                  <div className="skeleton-shimmer h-4 w-3/4" />
                  <div className="skeleton-shimmer h-6 w-24" />
                  <div className="skeleton-shimmer h-3.5 w-32" />
                  <div className="pt-2">
                    <div className="skeleton-shimmer-accent h-9 w-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
