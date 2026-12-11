// src/services/reportes.service.js — reporte de libros más prestados con caché en Redis (60 s)
import { prisma } from '../db.js';
import { guardar, leer } from '../lib/cache.js';

export const CLAVE_MAS_PRESTADOS = 'reportes:mas-prestados';
const TTL_SEGUNDOS = 60;

export async function masPrestados() {
  const enCache = await leer(CLAVE_MAS_PRESTADOS);
  if (enCache) return { fuente: 'cache', datos: enCache };

  const grupos = await prisma.prestamo.groupBy({
    by: ['libroId'],
    _count: { _all: true },
    orderBy: [{ _count: { libroId: 'desc' } }, { libroId: 'asc' }],
    take: 10,
  });
  const libros = await prisma.libro.findMany({
    where: { id: { in: grupos.map((g) => g.libroId) } },
    select: { id: true, titulo: true, autor: true },
  });
  const porId = new Map(libros.map((l) => [l.id, l]));
  const datos = grupos.map((g) => ({ ...porId.get(g.libroId), totalPrestamos: g._count._all }));

  await guardar(CLAVE_MAS_PRESTADOS, datos, TTL_SEGUNDOS);
  return { fuente: 'db', datos };
}
