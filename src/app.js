// src/app.js — configura Express (sin arrancarlo)
import express from 'express';
import morgan from 'morgan';
import authRouter from './routes/auth.routes.js';
import librosRouter from './routes/libros.routes.js';
import prestamosRouter from './routes/prestamos.routes.js';
import sociosRouter from './routes/socios.routes.js';
import reportesRouter from './routes/reportes.routes.js';
import { manejadorErrores } from './middlewares/errores.js';
import { carpetaPortadas } from './middlewares/subirPortada.js';
import { prisma } from './db.js';
import { cacheLista } from './lib/cache.js';

const app = express();

app.use(morgan('dev'));
app.use(express.json());

app.get('/', (req, res) => res.json({ nombre: 'Biblioteca API', version: '2.0' }));

// Salud: la consulta el gateway y el healthcheck de Docker
app.get('/salud', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ estado: 'ok', servicio: 'core', db: 'ok', cache: cacheLista() ? 'ok' : 'caido' });
  } catch {
    res.status(503).json({ estado: 'caido', servicio: 'core', db: 'caido' });
  }
});

app.use('/portadas', express.static(carpetaPortadas, { fallthrough: true, index: false }));
app.use('/api/auth', authRouter);
app.use('/api/libros', librosRouter);
app.use('/api/prestamos', prestamosRouter);
app.use('/api/socios', sociosRouter);
app.use('/api/reportes', reportesRouter);

// 404 para todo lo demás, en JSON (va después de las rutas)
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(manejadorErrores); // siempre al final

export default app;
