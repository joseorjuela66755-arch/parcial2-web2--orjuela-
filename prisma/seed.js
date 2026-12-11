// prisma/seed.js — deja la base EXACTAMENTE como la pide el enunciado (ids incluidos).
// Empieza vaciando las tablas y reiniciando los contadores de id: se puede correr las veces que quieras.
import bcrypt from 'bcrypt';
import { prisma } from '../src/db.js';

const DIA = 24 * 60 * 60 * 1000;
const PASSWORD = 'Biblio123!';

async function main() {
  await prisma.$executeRaw`TRUNCATE "Prestamo", "Libro", "Socio" RESTART IDENTITY CASCADE`;

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  await prisma.socio.createMany({
    data: [
      { nombre: 'Laura Gómez', email: 'laura@ucaldas.edu.co', passwordHash, rol: 'SOCIO' },
      { nombre: 'Andrés Ríos', email: 'andres@ucaldas.edu.co', passwordHash, rol: 'SOCIO' },
      { nombre: 'Sofía Marín', email: 'sofia@ucaldas.edu.co', passwordHash, rol: 'SOCIO' },
      { nombre: 'Marta Salazar', email: 'marta@ucaldas.edu.co', passwordHash, rol: 'BIBLIOTECARIO' },
    ],
  });

  await prisma.libro.createMany({
    data: [
      { titulo: 'Cien años de soledad', autor: 'Gabriel García Márquez', isbn: 'ISBN-001', ejemplaresTotales: 3, ejemplaresDisponibles: 3 },
      { titulo: 'El amor en los tiempos del cólera', autor: 'Gabriel García Márquez', isbn: 'ISBN-002', ejemplaresTotales: 2, ejemplaresDisponibles: 1 },
      { titulo: 'Clean Code', autor: 'Robert C. Martin', isbn: 'ISBN-003', ejemplaresTotales: 1, ejemplaresDisponibles: 0 },
      { titulo: 'Node.js Design Patterns', autor: 'Mario Casciaro', isbn: 'ISBN-004', ejemplaresTotales: 2, ejemplaresDisponibles: 1 },
      { titulo: 'La vorágine', autor: 'José Eustasio Rivera', isbn: 'ISBN-005', ejemplaresTotales: 1, ejemplaresDisponibles: 1 },
    ],
  });

  // Sofía (3) tiene tres préstamos ACTIVO y VENCIDOS: libros 2, 3 y 4 (prestados hace 20 días, límite de 14)
  // Al devolverlos se generan multas: 6 días y fracción de retraso → 7 días (toda fracción cuenta como día).
  const fechaPrestamo = new Date(Date.now() - 20 * DIA);
  const fechaLimite = new Date(Date.now() - 6 * DIA);
  for (const libroId of [2, 3, 4]) {
    await prisma.prestamo.create({ data: { socioId: 3, libroId, fechaPrestamo, fechaLimite } });
  }

  console.log(`🌱 Base sembrada: 4 socios (contraseña ${PASSWORD}), 5 libros y 3 préstamos vencidos de Sofía`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
