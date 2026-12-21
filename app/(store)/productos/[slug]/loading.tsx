export default function ProductoDetalleLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando producto"
      className="mx-auto w-full max-w-7xl px-4 py-12"
    >
      {/* Breadcrumb */}
      <div className="mb-8 flex items-center gap-2">
        <div className="skeleton-shimmer h-3 w-12" />
        <div className="skeleton-shimmer h-3 w-16" />
        <div className="skeleton-shimmer h-3 w-20" />
        <div className="skeleton-shimmer h-3 w-28" />
      </div>

      <div className="grid grid-cols-1 items-start gap-12 md:grid-cols-2">
        {/* Galería */}
        <div className="space-y-4">
          <div className="skeleton-shimmer aspect-square w-full border border-primary/15" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="skeleton-shimmer h-16 w-16 border border-primary/15"
              />
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="space-y-6">
          <div className="flex flex-col gap-5">
            <div className="skeleton-shimmer-accent h-7 w-28" />
            <div className="skeleton-shimmer h-4 w-24" />
            <div className="skeleton-shimmer h-10 w-3/4" />
            <div className="skeleton-shimmer h-3 w-24" />
            <div className="space-y-2.5 pt-1">
              <div className="skeleton-shimmer h-10 w-44" />
              <div className="skeleton-shimmer h-5 w-52" />
            </div>
          </div>

          <div className="skeleton-shimmer h-4 w-40" />

          <div className="flex items-center gap-4">
            <div className="skeleton-shimmer h-4 w-20" />
            <div className="skeleton-shimmer h-9 w-28" />
          </div>

          <div className="flex gap-3">
            <div className="skeleton-shimmer-accent h-12 flex-1" />
            <div className="skeleton-shimmer h-12 w-12 border border-primary/20" />
          </div>

          <div className="space-y-2.5 border border-primary/20 p-4">
            <div className="skeleton-shimmer h-3.5 w-64" />
            <div className="skeleton-shimmer h-3.5 w-56" />
          </div>
        </div>
      </div>
    </div>
  )
}
