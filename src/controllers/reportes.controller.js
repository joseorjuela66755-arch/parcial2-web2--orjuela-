// src/controllers/reportes.controller.js
import * as servicio from '../services/reportes.service.js';

export async function masPrestados(req, res, next) {
  try {
    const { fuente, datos } = await servicio.masPrestados();
    res.set('X-Cache', fuente === 'cache' ? 'HIT' : 'MISS').json(datos);
  } catch (error) {
    next(error);
  }
}
