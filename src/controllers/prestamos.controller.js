// src/controllers/prestamos.controller.js
import * as servicio from '../services/prestamos.service.js';

export async function prestar(req, res, next) {
  try {
    // El socio sale del token, NUNCA del cuerpo (aunque lo manden, se ignora)
    res.status(201).json(await servicio.prestar(req.usuario.id, req.body.libroId));
  } catch (error) {
    next(error);
  }
}

export async function devolver(req, res, next) {
  try {
    res.json(await servicio.devolver(req.params.id));
  } catch (error) {
    next(error);
  }
}

export async function mios(req, res, next) {
  try {
    res.json(await servicio.historialSocio(req.usuario.id, req.query.estado));
  } catch (error) {
    next(error);
  }
}

export async function historialSocio(req, res, next) {
  try {
    res.json(await servicio.historialSocio(req.params.id, req.query.estado));
  } catch (error) {
    next(error);
  }
}
