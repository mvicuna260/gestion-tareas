// Reglas de validación de la administración de usuarios
const { body, param } = require('express-validator');

const ROLES = ['admin', 'usuario'];

// PATCH /api/usuarios/:id/rol: { rol }
const cambiarRolRules = [
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un número entero positivo').toInt(),
  body('rol')
    .exists({ values: 'falsy' }).withMessage('El rol es obligatorio').bail()
    .isString().withMessage('El rol debe ser texto').bail()
    .isIn(ROLES).withMessage('El rol debe ser "admin" o "usuario"'),
];

module.exports = { cambiarRolRules };
