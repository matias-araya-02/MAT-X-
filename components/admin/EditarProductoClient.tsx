'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ImageUploader } from './ImageUploader'
import { ProductoForm, type ProductoFormData } from './ProductoForm'
import type { ImagenProductoAdmin } from './VariantesSection'

interface Categoria {
  id: string
  nombre: string
}

interface Marca {
  id: string
  nombre: string
}

interface Props {
  categorias: Categoria[]
  marcas: Marca[]
  producto: ProductoFormData & { id: string }
  imagenesIniciales: ImagenProductoAdmin[]
  descuentoTransferencia?: number
}

export function EditarProductoClient({
  categorias,
  marcas,
  producto,
  imagenesIniciales,
  descuentoTransferencia = 0,
}: Props) {
  const router = useRouter()
  const [imagenes, setImagenes] = useState<ImagenProductoAdmin[]>(imagenesIniciales)

  async function refreshImagenes() {
    const res = await fetch(`/api/admin/productos/${producto.id}`)
    if (res.ok) {
      const data = await res.json()
      setImagenes(
        (data.imagenes ?? []).map((img: ImagenProductoAdmin) => ({
          id: img.id,
          url: img.url,
          publicId: img.publicId,
          alt: img.alt ?? '',
          orden: img.orden,
          escala: img.escala ?? 100,
        }))
      )
    }
    router.refresh()
  }

  return (
    <>
      <div className="mb-8">
        <ImageUploader
          productoId={producto.id}
          imagenes={imagenes}
          onUpdate={refreshImagenes}
        />
      </div>

      <ProductoForm
        categorias={categorias}
        marcas={marcas}
        producto={producto}
        imagenesProducto={imagenes}
        descuentoTransferencia={descuentoTransferencia}
      />
    </>
  )
}
