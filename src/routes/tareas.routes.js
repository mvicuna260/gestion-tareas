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

/**
 * @openapi
 * /tareas:
 *   get:
 *     tags: [Tareas]
 *     summary: Lista las tareas (el usuario ve las suyas; el admin ve todas)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - name: estado
 *         in: query
 *         schema: { type: string, enum: [pendiente, en_progreso, completada] }
 *       - name: prioridad
 *         in: query
 *         schema: { type: string, enum: [baja, media, alta] }
 *     responses:
 *       200:
 *         description: Tareas con sus subtareas y su propietario, de la más nueva a la más antigua
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total: { type: integer, example: 1 }
 *                 tareas:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Tarea' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *   post:
 *     tags: [Tareas]
 *     summary: Crea una tarea para el usuario de la sesión
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             allOf:
 *               - $ref: '#/components/schemas/TareaEntrada'
 *               - required: [titulo]
 *     responses:
 *       201:
 *         description: Tarea creada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje: { type: string, example: Tarea creada }
 *                 tarea: { $ref: '#/components/schemas/Tarea' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 */
router.get('/', listarRules, validar, ctrl.listar);
router.post('/', crearRules, validar, ctrl.crear);
/**
 * @openapi
 * /tareas/{id}:
 *   parameters:
 *     - $ref: '#/components/parameters/Id'
 *   get:
 *     tags: [Tareas]
 *     summary: Obtiene una tarea con sus subtareas (propietario o admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: La tarea
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 tarea: { $ref: '#/components/schemas/Tarea' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/TareaNoEncontrada' }
 *   put:
 *     tags: [Tareas]
 *     summary: Actualiza una tarea (propietario o admin)
 *     description: Solo cambian los campos que se envían.
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/TareaEntrada' }
 *           example: { estado: en_progreso }
 *     responses:
 *       200:
 *         description: Tarea actualizada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje: { type: string, example: Tarea actualizada }
 *                 tarea: { $ref: '#/components/schemas/Tarea' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/TareaNoEncontrada' }
 *   delete:
 *     tags: [Tareas]
 *     summary: Elimina una tarea y sus subtareas (propietario o admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Tarea eliminada
 *         content:
 *           application/json:
 *             example: { mensaje: Tarea eliminada }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/TareaNoEncontrada' }
 */
router.get('/:id', idRules, validar, cargarTareaPropia, ctrl.obtener);
router.put('/:id', idRules, actualizarRules, validar, cargarTareaPropia, ctrl.actualizar);
router.delete('/:id', idRules, validar, cargarTareaPropia, ctrl.eliminar);
/**
 * @openapi
 * /tareas/{id}/ia/desglosar:
 *   post:
 *     tags: [IA]
 *     summary: Pide a la IA sugerencias de subtareas (no guarda nada)
 *     description: |
 *       Envía solo el título y la descripción de la tarea al asistente de IA y devuelve entre 2 y 6
 *       sugerencias ya validadas. No crea subtareas: la persona revisa, edita y elige cuáles guardar
 *       con POST /tareas/{id}/subtareas. Máximo 10 solicitudes cada 15 minutos por usuario.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     responses:
 *       200:
 *         description: Sugerencias que esperan confirmación
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 tareaId: { type: integer, example: 3 }
 *                 sugerencias:
 *                   type: array
 *                   items: { type: string }
 *                   example: [Conseguir cajas de cartón, Contratar el camión de mudanza, Avisar el cambio de dirección]
 *                 prioridadSugerida: { type: string, enum: [baja, media, alta], example: alta }
 *                 advertencias:
 *                   type: array
 *                   items: { type: string }
 *                   example: []
 *                 requiereConfirmacion: { type: boolean, example: true }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/TareaNoEncontrada' }
 *       429:
 *         description: Se alcanzó el límite de solicitudes a la IA
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: Alcanzaste el límite de solicitudes al asistente de IA. Intenta de nuevo en 15 minutos. }
 *       503:
 *         description: La IA no está disponible (sin API key, timeout, error del proveedor o respuesta inválida)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: El asistente de IA no está disponible en este momento. Intenta más tarde. }
 */
router.post('/:id/ia/desglosar', iaLimiter, idRules, validar, cargarTareaPropia, iaCtrl.desglosar);
/**
 * @openapi
 * /tareas/{id}/subtareas:
 *   post:
 *     tags: [Subtareas]
 *     summary: Guarda las subtareas confirmadas (escritas a mano o sugeridas por la IA)
 *     description: Entre 1 y 10 subtareas de 3 a 120 caracteres. Pasan por la misma validación venga o no el texto de la IA.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [subtareas]
 *             properties:
 *               subtareas:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 10
 *                 items:
 *                   type: object
 *                   required: [titulo]
 *                   properties:
 *                     titulo: { type: string, minLength: 3, maxLength: 120 }
 *                     generadaPorIA: { type: boolean, default: false }
 *           example:
 *             subtareas:
 *               - { titulo: Conseguir cajas de cartón, generadaPorIA: true }
 *               - { titulo: Contratar el camión de mudanza, generadaPorIA: true }
 *     responses:
 *       201:
 *         description: Subtareas guardadas
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje: { type: string, example: Subtareas guardadas }
 *                 subtareas:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Subtarea' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/TareaNoEncontrada' }
 */
router.post('/:id/subtareas', idRules, crearSubtareasRules, validar, cargarTareaPropia, subtareasCtrl.crear);

module.exports = router;
