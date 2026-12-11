// src/server.js — arranca HTTP + Socket.IO sobre el mismo servidor
import http from 'node:http';
import app from './app.js';
import { config } from './config/index.js';
import { iniciarSockets } from './socket.js';

const servidor = http.createServer(app);
iniciarSockets(servidor);

servidor.on('error', (error) => {
  if (error.code === 'EADDRINUSE') console.error(`❌ El puerto ${config.puerto} está ocupado`);
  throw error;
});

servidor.listen(config.puerto, () => {
  console.log(`Biblioteca API (core) en http://localhost:${config.puerto}`);
});
