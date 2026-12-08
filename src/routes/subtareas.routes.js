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

/**
 * @openapi
 * /subtareas/{id}:
 *   parameters:
 *     - $ref: '#/components/parameters/Id'
 *   patch:
 *     tags: [Subtareas]
 *     summary: Cambia el título o marca una subtarea como completada (dueño de la tarea o admin)
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               titulo: { type: string, minLength: 3, maxLength: 120 }
 *               completada: { type: boolean }
 *           example: { completada: true }
 *     responses:
 *       200:
 *         description: Subtarea actualizada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 subtarea: { $ref: '#/components/schemas/Subtarea' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/SubtareaNoEncontrada' }
 *   delete:
 *     tags: [Subtareas]
 *     summary: Elimina una subtarea (dueño de la tarea o admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Subtarea eliminada
 *         content:
 *           application/json:
 *             example: { mensaje: Subtarea eliminada }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404: { $ref: '#/components/responses/SubtareaNoEncontrada' }
 */
router.patch('/:id', idRules, actualizarSubtareaRules, validar, cargarSubtareaPropia, ctrl.actualizar);
router.delete('/:id', idRules, validar, cargarSubtareaPropia, ctrl.eliminar);

module.exports = router;
