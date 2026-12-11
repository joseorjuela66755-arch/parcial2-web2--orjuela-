// servicios/multas/src/app.js — multas en memoria, protegidas con x-token-interno
import express from 'express';

const VALOR_POR_DIA = Number(process.env.VALOR_MULTA_DIA ?? 1000);
const TOKEN_INTERNO = process.env.TOKEN_INTERNO;
if (!TOKEN_INTERNO) throw new Error('Falta TOKEN_INTERNO (revisa .env.example)');

const multas = []; // en memoria: se pierden al reiniciar (así lo pide el enunciado)
let siguienteId = 1;

const app = express();
app.use(express.json());

// TODO el servicio exige el token interno: solo el core (y el gateway para /salud) lo conocen
app.use((req, res, next) => {
  if (req.get('x-token-interno') !== TOKEN_INTERNO) {
    return res.status(401).json({ error: 'Token interno inválido o ausente' });
  }
  next();
});

app.get('/salud', (req, res) => res.json({ estado: 'ok', servicio: 'multas', multas: multas.length }));

app.post('/multas', (req, res) => {
  const { prestamoId, socioId, diasRetraso } = req.body ?? {};
  const enteros = [prestamoId, socioId, diasRetraso].every((n) => Number.isInteger(n) && n > 0);
  if (!enteros) {
    return res.status(400).json({ error: 'prestamoId, socioId y diasRetraso deben ser enteros positivos' });
  }
  const multa = {
    id: siguienteId++,
    prestamoId,
    socioId,
    diasRetraso,
    valorPorDia: VALOR_POR_DIA,
    monto: diasRetraso * VALOR_POR_DIA,
    creadaEn: new Date().toISOString(),
  };
  multas.push(multa);
  res.status(201).json(multa);
});

app.get('/multas', (req, res) => {
  const socioId = req.query.socioId ? Number(req.query.socioId) : undefined;
  res.json(socioId ? multas.filter((m) => m.socioId === socioId) : multas);
});

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo no es un JSON válido' });
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

export default app;
