// Rutas de tareas: conectan cada método HTTP y ruta con su función del controlador.
// Se montan en /api/tareas desde routes/index.js.
// Cada ruta encadena middlewares en orden: reglas → validar → permisos sobre la tarea → controlador.
const express = require('express');
const ctrl = require('../controllers/tareas.controller');
const subtareasCtrl = require('../controllers/subtareas.controller');
const iaCtrl = require('../controllers/ia.controller');
const { idRules, listarRules, crearRules, actualizarRules } = require('../validators/tarea.validator');
const { crearSubtareasRules } = require('../validators/subtarea.validator');
const validar = require('../middlewares/validar.middleware');
const { verificarToken } = require('../middlewares/auth.middleware');
const { cargarTareaPropia } = require('../middlewares/propiedad.middleware');
const { iaLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

// Todas las rutas de tareas exigen haber iniciado sesión
router.use(verificarToken);

router.get('/', listarRules, validar, ctrl.listar);
router.post('/', crearRules, validar, ctrl.crear);
router.get('/:id', idRules, validar, cargarTareaPropia, ctrl.obtener);
router.put('/:id', idRules, actualizarRules, validar, cargarTareaPropia, ctrl.actualizar);
router.delete('/:id', idRules, validar, cargarTareaPropia, ctrl.eliminar);
router.post('/:id/ia/desglosar', iaLimiter, idRules, validar, cargarTareaPropia, iaCtrl.desglosar);
router.post('/:id/subtareas', idRules, crearSubtareasRules, validar, cargarTareaPropia, subtareasCtrl.crear);

module.exports = router;
