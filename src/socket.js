// src/socket.js — Socket.IO con autenticación JWT y salas por usuario/rol
import { Server } from 'socket.io';
import { decodificarToken } from './middlewares/auth.js';

let io = null;

export function iniciarSockets(servidorHttp) {
  io = new Server(servidorHttp, { cors: { origin: '*' } });

  // Se ejecuta en el handshake: sin token válido no hay conexión
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Token requerido'));
    try {
      socket.data.usuario = decodificarToken(token);
      next();
    } catch {
      next(new Error('Token inválido'));
    }
  });

  io.on('connection', (socket) => {
    const { id, rol } = socket.data.usuario;
    socket.join(`socio:${id}`);
    if (rol === 'BIBLIOTECARIO') socket.join('bibliotecarios');
  });

  return io;
}

export function emitir(sala, evento, datos) {
  io?.to(sala).emit(evento, datos);
}
