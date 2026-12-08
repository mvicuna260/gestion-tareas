// Rutas de subtareas. Se montan en /api/subtareas desde routes/index.js.
// (Crear subtareas es POST /api/tareas/:id/subtareas y está en tareas.routes.js.)
const express = require('express');
const ctrl = require('../controllers/subtareas.controller');
const { actualizarSubtareaRules } = require('../validators/subtarea.validator');
const { idRules } = require('../validators/tarea.validator');
const validar = require('../middlewares/validar.middleware');
const { verificarToken } = require('../middlewares/auth.middleware');
const { cargarSubtareaPropia } = require('../middlewares/propiedad.middleware');

const router = express.Router();

router.use(verificarToken);

router.patch('/:id', idRules, actualizarSubtareaRules, validar, cargarSubtareaPropia, ctrl.actualizar);
router.delete('/:id', idRules, validar, cargarSubtareaPropia, ctrl.eliminar);

module.exports = router;
