// Revisa el resultado de las reglas de express-validator que corrieron antes en la ruta.
// Si alguna falló, responde 400 con el formato común de la API y el controlador no se ejecuta.
const { validationResult } = require('express-validator');

function validar(req, res, next) {
  const errores = validationResult(req);
  if (errores.isEmpty()) return next();

  // Un solo mensaje por campo: el primero que falló
  const detalles = errores.array({ onlyFirstError: true }).map((error) => ({
    campo: error.path,
    mensaje: error.msg,
  }));
  return res.status(400).json({ error: 'Datos inválidos', detalles });
}

module.exports = validar;
