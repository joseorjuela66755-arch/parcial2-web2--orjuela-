// src/config/index.js — toda la configuración en un solo lugar
import 'dotenv/config';

const requerida = (nombre) => {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre} (revisa .env.example)`);
  return valor;
};

export const config = {
  puerto: Number(process.env.PORT ?? 4001),
  jwtSecreto: requerida('JWT_SECRET'),
  jwtExpira: process.env.JWT_EXPIRES_IN ?? '2h',
  multasUrl: process.env.MULTAS_URL ?? 'http://localhost:4002',
  tokenInterno: requerida('TOKEN_INTERNO'),
  redisUrl: process.env.REDIS_URL ?? 'redis://localhost:6379',
  carpetaUploads: process.env.UPLOADS_DIR ?? 'uploads',
};
