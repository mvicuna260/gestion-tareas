// Reglas de validación del registro y el login (express-validator).
// Cada regla limpia el dato (trim, minúsculas) y lo revisa; validar.middleware junta los errores.
const { body } = require('express-validator');

// Campo de texto obligatorio: tiene que venir, ser texto y no quedar vacío al quitarle los espacios
const textoObligatorio = (campo, mensajeObligatorio) =>
  body(campo)
    .exists({ values: 'falsy' }).withMessage(mensajeObligatorio).bail()
    .isString().withMessage(`El campo ${campo} debe ser texto`).bail()
    .trim()
    .notEmpty().withMessage(mensajeObligatorio).bail();

// Email: se guarda y se busca siempre en minúsculas
const reglaEmail = () =>
  textoObligatorio('email', 'El email es obligatorio')
    .isEmail().withMessage('El email no es válido').bail()
    .isLength({ max: 120 }).withMessage('El email no puede superar los 120 caracteres')
    .toLowerCase();

// POST /api/auth/registro: { nombre, email, password }
// Un campo "rol" en el body no tiene regla, así que matchedData() lo descarta.
const registroRules = [
  textoObligatorio('nombre', 'El nombre es obligatorio')
    .isLength({ max: 60 }).withMessage('El nombre no puede superar los 60 caracteres'),
  reglaEmail(),
  body('password')
    .exists({ values: 'falsy' }).withMessage('La contraseña es obligatoria').bail()
    .isString().withMessage('La contraseña debe ser texto').bail()
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres').bail()
    // bcrypt solo usa los primeros 72 bytes de la contraseña
    .isLength({ max: 72 }).withMessage('La contraseña no puede superar los 72 caracteres').bail()
    .matches(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/).withMessage('La contraseña debe tener al menos una letra').bail()
    .matches(/\d/).withMessage('La contraseña debe tener al menos un número'),
];

// POST /api/auth/login: { email, password }
const loginRules = [
  reglaEmail(),
  body('password')
    .exists({ values: 'falsy' }).withMessage('La contraseña es obligatoria').bail()
    .isString().withMessage('La contraseña debe ser texto'),
];

module.exports = { registroRules, loginRules };
