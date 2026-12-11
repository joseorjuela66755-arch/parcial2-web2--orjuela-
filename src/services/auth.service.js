// src/services/auth.service.js — registro e inicio de sesión
import bcrypt from 'bcrypt';
import { prisma } from '../db.js';
import { conflicto, noAutenticado } from '../errores.js';
import { firmarToken } from '../middlewares/auth.js';

// Nunca se devuelve el hash
const publico = ({ passwordHash, ...socio }) => socio;

export async function registrar({ nombre, email, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  try {
    // El rol NO lo decide el cliente: todo registro es SOCIO
    const socio = await prisma.socio.create({ data: { nombre, email, passwordHash, rol: 'SOCIO' } });
    return { token: firmarToken(socio), socio: publico(socio) };
  } catch (error) {
    if (error.code === 'P2002') throw conflicto('Ya existe un socio con ese email');
    throw error;
  }
}

export async function login({ email, password }) {
  const socio = await prisma.socio.findUnique({ where: { email } });
  // Mismo mensaje si el email no existe o la contraseña falla: no revelar cuál
  const ok = socio && (await bcrypt.compare(password, socio.passwordHash));
  if (!ok) throw noAutenticado('Credenciales inválidas');
  return { token: firmarToken(socio), socio: publico(socio) };
}
