// src/lib/multas.js — cliente HTTP del microservicio de multas
import { config } from '../config/index.js';

export async function crearMulta({ prestamoId, socioId, diasRetraso }) {
  const r = await fetch(`${config.multasUrl}/multas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-token-interno': config.tokenInterno },
    body: JSON.stringify({ prestamoId, socioId, diasRetraso }),
    signal: AbortSignal.timeout(3000),
  });
  if (!r.ok) throw new Error(`multas respondió ${r.status}`);
  return r.json();
}
