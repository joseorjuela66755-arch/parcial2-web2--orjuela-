// src/controllers/auth.controller.js
import * as servicio from '../services/auth.service.js';

export async function registro(req, res, next) {
  try {
    const { nombre, email, password } = req.body; // "rol" se ignora a propósito
    res.status(201).json(await servicio.registrar({ nombre, email, password }));
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    res.json(await servicio.login({ email: req.body.email, password: req.body.password }));
  } catch (error) {
    next(error);
  }
}
