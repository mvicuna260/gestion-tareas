// Reglas de validación de las subtareas.
// Las sugerencias de la IA pasan por estas mismas reglas antes de guardarse: se tratan como cualquier dato externo.
const { body } = require('express-validator');

const MENSAJE_LARGO = 'El título de la subtarea debe tener entre 3 y 120 caracteres';

// POST /api/tareas/:id/subtareas: { subtareas: [{ titulo, generadaPorIA }] }
const crearSubtareasRules = [
  body('subtareas')
    .isArray({ min: 1, max: 10 }).withMessage('Debes enviar entre 1 y 10 subtareas'),
  // El * recorre cada elemento del arreglo
  body('subtareas.*.titulo')
    .exists({ values: 'falsy' }).withMessage('El título de la subtarea es obligatorio').bail()
    .isString().withMessage('El título de la subtarea debe ser texto').bail()
    .trim()
    .isLength({ min: 3, max: 120 }).withMessage(MENSAJE_LARGO),
  body('subtareas.*.generadaPorIA')
    .optional()
    .isBoolean({ strict: true }).withMessage('generadaPorIA debe ser true o false').bail()
    .toBoolean(),
];

// PATCH /api/subtareas/:id: { titulo?, completada? }
const actualizarSubtareaRules = [
  body('titulo')
    .optional()
    .isString().withMessage('El título de la subtarea debe ser texto').bail()
    .trim()
    .isLength({ min: 3, max: 120 }).withMessage(MENSAJE_LARGO),
  body('completada')
    .optional()
    .isBoolean({ strict: true }).withMessage('completada debe ser true o false').bail()
    .toBoolean(),
];

module.exports = { crearSubtareasRules, actualizarSubtareaRules };
