// Reglas de validación de las tareas (body, params y query).
// Primero se limpia el dato (trim) y después se revisa contra largos máximos y listas blancas.
const { body, param, query } = require('express-validator');
const { ESTADOS, PRIORIDADES } = require('../models/tarea.model');

const MENSAJE_ESTADO = `El estado debe ser uno de: ${ESTADOS.join(', ')}`;
const MENSAJE_PRIORIDAD = `La prioridad debe ser una de: ${PRIORIDADES.join(', ')}`;

// :id en la ruta: entero positivo (así "abc" o "1 OR 1=1" nunca llegan a la consulta)
const idRules = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un número entero positivo').toInt(),
];

// GET /api/tareas?estado=&prioridad=: los filtros solo aceptan valores de la lista blanca
// (un filtro vacío, como ?estado=, se ignora)
const listarRules = [
  query('estado')
    .optional({ values: 'falsy' })
    .isString().withMessage(MENSAJE_ESTADO).bail()
    .isIn(ESTADOS).withMessage(MENSAJE_ESTADO),
  query('prioridad')
    .optional({ values: 'falsy' })
    .isString().withMessage(MENSAJE_PRIORIDAD).bail()
    .isIn(PRIORIDADES).withMessage(MENSAJE_PRIORIDAD),
];

// Reglas de los campos de una tarea. En crear el título es obligatorio; en actualizar, todo es opcional.
function reglasCampos({ tituloObligatorio }) {
  const titulo = tituloObligatorio
    ? body('titulo').exists({ values: 'null' }).withMessage('El título es obligatorio').bail()
    : body('titulo').optional();

  return [
    titulo
      .isString().withMessage('El título debe ser texto').bail()
      .trim()
      .notEmpty().withMessage('El título es obligatorio').bail()
      .isLength({ max: 100 }).withMessage('El título no puede superar los 100 caracteres'),
    body('descripcion')
      .optional({ values: 'null' })
      .isString().withMessage('La descripción debe ser texto').bail()
      .trim()
      .isLength({ max: 500 }).withMessage('La descripción no puede superar los 500 caracteres'),
    body('estado')
      .optional()
      .isString().withMessage(MENSAJE_ESTADO).bail()
      .isIn(ESTADOS).withMessage(MENSAJE_ESTADO),
    body('prioridad')
      .optional()
      .isString().withMessage(MENSAJE_PRIORIDAD).bail()
      .isIn(PRIORIDADES).withMessage(MENSAJE_PRIORIDAD),
    body('fechaLimite')
      .optional({ values: 'falsy' })
      .isISO8601({ strict: true, strictSeparator: true }).withMessage('La fecha límite debe ser una fecha válida con formato AAAA-MM-DD'),
  ];
}

// POST /api/tareas
const crearRules = reglasCampos({ tituloObligatorio: true });

// PUT /api/tareas/:id
const actualizarRules = reglasCampos({ tituloObligatorio: false });

module.exports = { idRules, listarRules, crearRules, actualizarRules };
