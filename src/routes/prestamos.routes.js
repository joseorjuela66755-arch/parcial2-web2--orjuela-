// src/routes/prestamos.routes.js — todas requieren token
import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as controlador from '../controllers/prestamos.controller.js';
import { validar } from '../middlewares/validar.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();
router.use(verificarToken);

// El socioId sale del token: si viene en el cuerpo se ignora
router.post(
  '/',
  permitirRoles('SOCIO', 'BIBLIOTECARIO'),
  body('libroId').isInt({ min: 1 }).withMessage('libroId debe ser un entero positivo').toInt(),
  validar,
  controlador.prestar
);

router.get(
  '/mios',
  query('estado').optional().isIn(['ACTIVO', 'DEVUELTO']).withMessage('estado debe ser ACTIVO o DEVUELTO'),
  validar,
  controlador.mios
);

router.patch(
  '/:id/devolucion',
  permitirRoles('BIBLIOTECARIO'),
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo').toInt(),
  validar,
  controlador.devolver
);

export default router;
