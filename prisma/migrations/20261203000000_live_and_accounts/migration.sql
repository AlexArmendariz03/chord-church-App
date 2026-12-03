-- Nombre visible y cuentas desactivables
ALTER TABLE "User" ADD COLUMN "name" TEXT;
ALTER TABLE "User" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

-- Posición en vivo del dirigente, para que los demás lo sigan
ALTER TABLE "Service" ADD COLUMN "liveSongId" TEXT;
ALTER TABLE "Service" ADD COLUMN "livePage" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Service" ADD COLUMN "liveGuideStep" INTEGER;
ALTER TABLE "Service" ADD COLUMN "liveUpdatedAt" TIMESTAMP(3);
