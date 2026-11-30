-- CreateTable
CREATE TABLE "BannerShowcase" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "activo" BOOLEAN NOT NULL DEFAULT false,
    "etiqueta" TEXT,
    "titulo" TEXT,
    "palabraFondo" TEXT,
    "descripcion" TEXT,
    "items" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "botonTexto" TEXT,
    "botonUrl" TEXT,
    "imagenUrl" TEXT,
    "imagenPublicId" TEXT,

    CONSTRAINT "BannerShowcase_pkey" PRIMARY KEY ("id")
);
