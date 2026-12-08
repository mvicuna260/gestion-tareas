// Router principal: reúne todas las rutas de la API bajo el prefijo /api (ver app.js).
const express = require('express');
const tareasRoutes = require('./tareas.routes');

const router = express.Router();

// GET /api/health: permite comprobar que el servidor está arriba
router.get('/health', (req, res) => {
  res.json({ estado: 'ok' });
});

router.use('/tareas', tareasRoutes);

module.exports = router;
