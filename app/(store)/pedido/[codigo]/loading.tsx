export default function PedidoLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando pedido"
      className="mx-auto w-full max-w-2xl px-4 pb-12 pt-6 sm:py-12"
    >
      <div className="mb-8 flex flex-col items-center text-center">
        <div className="skeleton-shimmer mb-4 h-14 w-14 border border-primary/20" />
        <div className="skeleton-shimmer h-8 w-56" />
        <div className="skeleton-shimmer mt-2 h-4 w-72" />
      </div>

      <div className="border border-primary/20 bg-white">
        <div className="space-y-2 border-b border-primary/15 p-5 sm:p-6">
          <div className="skeleton-shimmer h-3 w-28" />
          <div className="skeleton-shimmer h-7 w-20" />
          <div className="skeleton-shimmer h-3 w-36" />
        </div>
        <div className="space-y-3 p-5 sm:p-6">
          <div className="skeleton-shimmer h-12 w-full" />
          <div className="skeleton-shimmer h-12 w-full" />
          <div className="skeleton-shimmer h-10 w-full" />
        </div>
      </div>
    </div>
  )
}
