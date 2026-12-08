// Middlewares que van al final de app.js: ruta inexistente y manejo global de errores.

const MENSAJE_ERROR_INTERNO = 'Ocurrió un error interno en el servidor. Por favor, intente más tarde.';

// Si ninguna ruta respondió, la ruta no existe
function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

// Manejador global de errores. Express lo reconoce porque recibe 4 parámetros (err, req, res, next).
// En Express 5 también le llegan solos los errores de las funciones async (promesas rechazadas).
function manejarErrores(err, req, res, next) {
  // Si la respuesta ya empezó a enviarse, se la dejamos al manejador por defecto de Express
  if (res.headersSent) return next(err);

  // Errores al leer el cuerpo (los genera express.json): son culpa de la petición, no del servidor
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la solicitud supera el máximo permitido (10 kb)' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Datos inválidos',
      detalles: [{ campo: 'body', mensaje: 'El cuerpo de la solicitud no es un JSON válido' }],
    });
  }

  // Segunda barrera: si un dato llega al modelo y no cumple sus reglas, es un 400 y no un 500
  if (err.name === 'SequelizeValidationError') {
    const detalles = err.errors.map((error) => ({ campo: error.path, mensaje: error.message }));
    return res.status(400).json({ error: 'Datos inválidos', detalles });
  }

  // El detalle queda solo en la consola del servidor
  console.error('❌ Error interno detectado:', err);

  // Al cliente solo le devolvemos un mensaje genérico, sin detalles técnicos ni stack trace
  res.status(500).json({ error: MENSAJE_ERROR_INTERNO });
}

module.exports = { rutaNoEncontrada, manejarErrores };
