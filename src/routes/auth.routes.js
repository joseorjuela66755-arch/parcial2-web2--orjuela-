// src/routes/auth.routes.js — públicas
import { Router } from 'express';
import { body } from 'express-validator';
import * as controlador from '../controllers/auth.controller.js';
import { validar } from '../middlewares/validar.js';

const router = Router();

router.post(
  '/registro',
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
  body('email').trim().isEmail().withMessage('Email inválido').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres'),
  validar,
  controlador.registro
);

router.post(
  '/login',
  body('email').trim().isEmail().withMessage('Email inválido').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().notEmpty().withMessage('La contraseña es obligatoria'),
  validar,
  controlador.login
);

export default router;
