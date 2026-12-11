// src/services/prestamos.service.js — las reglas de negocio de los préstamos
import { prisma } from '../db.js';
import { conflicto, noEncontrado } from '../errores.js';
import { crearMulta } from '../lib/multas.js';
import { borrar } from '../lib/cache.js';
import { emitir } from '../socket.js';
import { CLAVE_MAS_PRESTADOS } from './reportes.service.js';

const DIA = 24 * 60 * 60 * 1000;
const MAX_ACTIVOS = 3;

export async function prestar(socioId, libroId) {
  const prestamo = await prisma.$transaction(async (tx) => {
    const socio = await tx.socio.findUnique({ where: { id: socioId } });
    if (!socio) throw noEncontrado('Socio no encontrado');

    const libro = await tx.libro.findUnique({ where: { id: libroId } });
    if (!libro) throw noEncontrado('Libro no encontrado');

    const activos = await tx.prestamo.count({ where: { socioId, estado: 'ACTIVO' } });
    if (activos >= MAX_ACTIVOS) throw conflicto(`El socio ya tiene ${MAX_ACTIVOS} préstamos activos`);

    // La condición viaja DENTRO del UPDATE: la base revisa y descuenta en un solo paso,
    // aunque lleguen 10 peticiones a la vez por el último ejemplar
    const { count } = await tx.libro.updateMany({
      where: { id: libroId, ejemplaresDisponibles: { gt: 0 } },
      data: { ejemplaresDisponibles: { decrement: 1 } },
    });
    if (count === 0) throw conflicto(`No quedan ejemplares disponibles de "${libro.titulo}"`);

    return tx.prestamo.create({
      data: { socioId, libroId, fechaLimite: new Date(Date.now() + 14 * DIA) },
      include: { libro: { select: { id: true, titulo: true } }, socio: { select: { id: true, nombre: true } } },
    });
  });

  // Después del commit: el reporte cambió y los bibliotecarios se enteran
  await borrar(CLAVE_MAS_PRESTADOS);
  emitir('bibliotecarios', 'prestamo:nuevo', {
    prestamoId: prestamo.id,
    socio: prestamo.socio,
    libro: prestamo.libro,
    fechaLimite: prestamo.fechaLimite,
  });
  return prestamo;
}

export function calcularDiasRetraso(fechaLimite, fechaDevolucion) {
  const diferencia = fechaDevolucion.getTime() - fechaLimite.getTime();
  return diferencia > 0 ? Math.ceil(diferencia / DIA) : 0;
}

export async function devolver(id) {
  const prestamo = await prisma.$transaction(async (tx) => {
    const actual = await tx.prestamo.findUnique({ where: { id } });
    if (!actual) throw noEncontrado('Préstamo no encontrado');

    // Mismo patrón: solo cambia si sigue ACTIVO (dos devoluciones simultáneas → una gana)
    const { count } = await tx.prestamo.updateMany({
      where: { id, estado: 'ACTIVO' },
      data: { estado: 'DEVUELTO', fechaDevolucion: new Date() },
    });
    if (count === 0) throw conflicto('El préstamo ya fue devuelto');

    await tx.libro.update({
      where: { id: actual.libroId },
      data: { ejemplaresDisponibles: { increment: 1 } },
    });

    return tx.prestamo.findUnique({ where: { id }, include: { libro: { select: { id: true, titulo: true } } } });
  });

  // La devolución YA está confirmada: un fallo de multas no la deshace
  const diasRetraso = calcularDiasRetraso(prestamo.fechaLimite, prestamo.fechaDevolucion);
  let multa = null;
  if (diasRetraso > 0) {
    try {
      multa = await crearMulta({ prestamoId: prestamo.id, socioId: prestamo.socioId, diasRetraso });
    } catch (error) {
      console.error(`Multas no disponible (préstamo ${prestamo.id}):`, error.message);
      multa = { pendiente: true, diasRetraso };
    }
  }

  emitir(`socio:${prestamo.socioId}`, 'prestamo:devuelto', {
    prestamoId: prestamo.id,
    libro: prestamo.libro,
    fechaDevolucion: prestamo.fechaDevolucion,
    diasRetraso,
    multa,
  });

  return { ...prestamo, diasRetraso, multa };
}

export async function historialSocio(socioId, estado) {
  const socio = await prisma.socio.findUnique({ where: { id: socioId } });
  if (!socio) throw noEncontrado('Socio no encontrado');

  // Una sola consulta con include: nada de N+1
  return prisma.prestamo.findMany({
    where: { socioId, estado: estado || undefined },
    orderBy: [{ fechaPrestamo: 'desc' }, { id: 'desc' }],
    include: { libro: { select: { id: true, titulo: true, autor: true } } },
  });
}
