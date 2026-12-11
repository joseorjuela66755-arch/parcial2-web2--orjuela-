// src/routes/reportes.routes.js — solo BIBLIOTECARIO
import { Router } from 'express';
import * as controlador from '../controllers/reportes.controller.js';
import { verificarToken, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/mas-prestados', verificarToken, permitirRoles('BIBLIOTECARIO'), controlador.masPrestados);

export default router;
