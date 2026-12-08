// Router principal: reúne todas las rutas de la API bajo el prefijo /api (ver app.js).
const express = require('express');
const authRoutes = require('./auth.routes');
const tareasRoutes = require('./tareas.routes');
const subtareasRoutes = require('./subtareas.routes');
const usuariosRoutes = require('./usuarios.routes');

const router = express.Router();

/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Salud]
 *     summary: Comprueba que el servidor está arriba
 *     responses:
 *       200:
 *         description: El servidor responde
 *         content:
 *           application/json:
 *             example: { estado: ok }
 */
router.get('/health', (req, res) => {
  res.json({ estado: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/tareas', tareasRoutes);
router.use('/subtareas', subtareasRoutes);
router.use('/usuarios', usuariosRoutes);

module.exports = router;
