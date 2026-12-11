// src/middlewares/subirPortada.js — Multer: solo imágenes, máximo 1 MB, en uploads/portadas
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from '../config/index.js';
import { datosInvalidos } from '../errores.js';

export const carpetaPortadas = path.resolve(config.carpetaUploads, 'portadas');
fs.mkdirSync(carpetaPortadas, { recursive: true });

const EXTENSIONES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const almacenamiento = multer.diskStorage({
  destination: carpetaPortadas,
  // Nombre generado por nosotros: nunca confiar en el nombre original
  filename: (req, file, cb) => cb(null, `libro-${req.params.id}-${Date.now()}${EXTENSIONES[file.mimetype]}`),
});

export const subirPortada = multer({
  storage: almacenamiento,
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (EXTENSIONES[file.mimetype]) return cb(null, true);
    cb(datosInvalidos('Solo se permiten imágenes (jpg, png, webp, gif)'));
  },
}).single('portada');
