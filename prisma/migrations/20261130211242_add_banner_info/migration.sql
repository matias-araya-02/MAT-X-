-- CreateTable
CREATE TABLE "BannerInfo" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "activo" BOOLEAN NOT NULL DEFAULT false,
    "imagenUrl" TEXT,
    "imagenPublicId" TEXT,
    "overlay" INTEGER NOT NULL DEFAULT 40,
    "altura" INTEGER NOT NULL DEFAULT 140,
    "anchoCompleto" BOOLEAN NOT NULL DEFAULT true,
    "marquee" BOOLEAN NOT NULL DEFAULT true,
    "texto" TEXT,

    CONSTRAINT "BannerInfo_pkey" PRIMARY KEY ("id")
);
