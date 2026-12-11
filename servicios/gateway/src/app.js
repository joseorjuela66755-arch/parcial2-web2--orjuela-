// servicios/gateway/src/app.js — reenvía /api, /portadas y /socket.io al core; /multas no se expone
import express from 'express';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';

const CORE_URL = process.env.CORE_URL ?? 'http://core:4001';
const MULTAS_URL = process.env.MULTAS_URL ?? 'http://multas:4002';
const TOKEN_INTERNO = process.env.TOKEN_INTERNO ?? '';

// pathFilter (no app.use('/api', ...)) para que la ruta llegue completa al core
export const proxyCore = createProxyMiddleware({
  target: CORE_URL,
  changeOrigin: true,
  ws: true, // WebSockets de Socket.IO
  pathFilter: ['/api', '/portadas', '/socket.io'],
  on: {
    error: (err, req, res) => {
      console.error('Proxy → core:', err.message);
      // En un upgrade de WebSocket "res" es un socket, no una respuesta HTTP
      if (typeof res.status === 'function' && !res.headersSent) {
        res.status(502).json({ error: 'El servicio core no está disponible' });
      } else {
        res.destroy?.();
      }
    },
  },
});

async function consultar(url, headers = {}) {
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(2000) });
    return r.ok ? 'ok' : 'caido';
  } catch {
    return 'caido';
  }
}

const app = express();
app.use(morgan('dev'));

app.get('/salud', async (req, res) => {
  const [core, multas] = await Promise.all([
    consultar(`${CORE_URL}/salud`),
    consultar(`${MULTAS_URL}/salud`, { 'x-token-interno': TOKEN_INTERNO }),
  ]);
  const todoOk = core === 'ok' && multas === 'ok';
  res.status(todoOk ? 200 : 503).json({ gateway: 'ok', core, multas });
});

// El microservicio de multas es interno: desde afuera no existe
app.use('/multas', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

app.use(proxyCore);

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

export default app;
