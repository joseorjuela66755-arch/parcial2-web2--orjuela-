// src/middlewares/auth.js — autenticación (JWT) y autorización por roles
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { noAutenticado, prohibido } from '../errores.js';

export function firmarToken(socio) {
  return jwt.sign({ sub: socio.id, rol: socio.rol }, config.jwtSecreto, { expiresIn: config.jwtExpira });
}

// Devuelve { id, rol } o lanza: lo reutiliza Socket.IO
export function decodificarToken(token) {
  const payload = jwt.verify(token, config.jwtSecreto);
  return { id: Number(payload.sub), rol: payload.rol };
}

export function verificarToken(req, res, next) {
  const [esquema, token] = (req.headers.authorization ?? '').split(' ');
  if (esquema !== 'Bearer' || !token) return next(noAutenticado('Falta el header Authorization: Bearer <token>'));
  try {
    req.usuario = decodificarToken(token);
    next();
  } catch {
    next(noAutenticado('Token inválido o expirado'));
  }
}

export const permitirRoles = (...roles) => (req, res, next) => {
  if (!req.usuario) return next(noAutenticado());
  if (!roles.includes(req.usuario.rol)) return next(prohibido(`Requiere rol: ${roles.join(' o ')}`));
  next();
};
