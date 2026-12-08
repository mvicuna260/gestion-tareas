// Router principal: reúne todas las rutas de la API bajo el prefijo /api (ver app.js).
const express = require('express');
const authRoutes = require('./auth.routes');
const tareasRoutes = require('./tareas.routes');
const subtareasRoutes = require('./subtareas.routes');
const usuariosRoutes = require('./usuarios.routes');

const router = express.Router();

// GET /api/health: permite comprobar que el servidor está arriba
router.get('/health', (req, res) => {
  res.json({ estado: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/tareas', tareasRoutes);
router.use('/subtareas', subtareasRoutes);
router.use('/usuarios', usuariosRoutes);

module.exports = router;
