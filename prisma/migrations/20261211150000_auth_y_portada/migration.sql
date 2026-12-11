-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('SOCIO', 'BIBLIOTECARIO');

-- AlterTable
ALTER TABLE "Libro" ADD COLUMN     "portada" TEXT;

-- AlterTable
ALTER TABLE "Socio" ADD COLUMN     "passwordHash" TEXT NOT NULL,
ADD COLUMN     "rol" "Rol" NOT NULL DEFAULT 'SOCIO';
