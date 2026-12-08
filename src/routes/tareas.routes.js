// Rutas de tareas: conectan cada método HTTP y ruta con su función del controlador.
// Se montan en /api/tareas desde routes/index.js.
const express = require('express');
const ctrl = require('../controllers/tareas.controller');
const { verificarToken } = require('../middlewares/auth.middleware');

const router = express.Router();

// Todas las rutas de tareas exigen haber iniciado sesión
router.use(verificarToken);
router.get('/', ctrl.listar);
router.post('/', ctrl.crear);
router.get('/:id', ctrl.obtener);
router.put('/:id', ctrl.actualizar);
router.delete('/:id', ctrl.eliminar);

module.exports = router;
