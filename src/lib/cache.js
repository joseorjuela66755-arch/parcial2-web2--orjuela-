// src/lib/cache.js — cliente Redis. Si Redis se cae, la API sigue funcionando sin caché.
import { createClient } from 'redis';
import { config } from '../config/index.js';

const cliente = createClient({ url: config.redisUrl, socket: { reconnectStrategy: (n) => Math.min(n * 200, 3000) } });
cliente.on('error', (e) => console.error('Redis:', e.message));
cliente.connect().catch(() => {}); // reintenta solo

export async function leer(clave) {
  if (!cliente.isReady) return null;
  try {
    const valor = await cliente.get(clave);
    return valor ? JSON.parse(valor) : null;
  } catch {
    return null;
  }
}

export async function guardar(clave, valor, segundos) {
  if (!cliente.isReady) return;
  try {
    await cliente.set(clave, JSON.stringify(valor), { EX: segundos });
  } catch {}
}

export async function borrar(clave) {
  if (!cliente.isReady) return;
  try {
    await cliente.del(clave);
  } catch {}
}

export const cacheLista = () => cliente.isReady;
