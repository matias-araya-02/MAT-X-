interface Props {
  size?: number
  className?: string
}

// Lupa pixelada sobre grilla 18x18 para mantener el mismo trazo que PixelCart y PixelHeart
export function PixelSearch({ size = 22, className = '' }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 18 18"
      fill="currentColor"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Aro superior */}
      <rect x="5" y="1" width="5" height="1" />
      <rect x="3" y="2" width="2" height="1" />
      <rect x="10" y="2" width="2" height="1" />
      <rect x="2" y="3" width="1" height="2" />
      <rect x="12" y="3" width="1" height="2" />

      {/* Laterales */}
      <rect x="1" y="5" width="1" height="5" />
      <rect x="13" y="5" width="1" height="5" />

      {/* Aro inferior */}
      <rect x="2" y="10" width="1" height="2" />
      <rect x="12" y="10" width="1" height="2" />
      <rect x="3" y="12" width="2" height="1" />
      <rect x="10" y="12" width="2" height="1" />
      <rect x="5" y="13" width="5" height="1" />

      {/* Destello interior */}
      <rect x="4" y="4" width="2" height="1" />
      <rect x="4" y="5" width="1" height="1" />

      {/* Mango diagonal */}
      <rect x="12" y="11" width="1" height="1" />
      <rect x="12" y="12" width="2" height="1" />
      <rect x="13" y="13" width="2" height="1" />
      <rect x="14" y="14" width="2" height="1" />
      <rect x="15" y="15" width="2" height="2" />
    </svg>
  )
}
