// Rutas de tareas: conectan cada método HTTP y ruta con su función del controlador.
// Se montan en /api/tareas desde routes/index.js.
const express = require('express');
const ctrl = require('../controllers/tareas.controller');

const router = express.Router();

router.get('/', ctrl.listar);
router.post('/', ctrl.crear);
router.get('/:id', ctrl.obtener);
router.put('/:id', ctrl.actualizar);
router.delete('/:id', ctrl.eliminar);

module.exports = router;
