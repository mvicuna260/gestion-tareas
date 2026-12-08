// Middlewares que van al final de app.js: ruta inexistente y manejo global de errores.

// Si ninguna ruta respondió, la ruta no existe
function rutaNoEncontrada(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

// Manejador global de errores. Express lo reconoce porque recibe 4 parámetros (err, req, res, next).
// En Express 5 también le llegan solos los errores de las funciones async (promesas rechazadas).
function manejarErrores(err, req, res, next) {
  // Si la respuesta ya empezó a enviarse, se la dejamos al manejador por defecto de Express
  if (res.headersSent) return next(err);

  // El detalle queda solo en la consola del servidor
  console.error('❌ Error interno detectado:', err);

  // Al cliente solo le devolvemos un mensaje genérico, sin detalles técnicos ni stack trace
  res.status(500).json({
    error: 'Ocurrió un error interno en el servidor. Por favor, intente más tarde.',
  });
}

module.exports = { rutaNoEncontrada, manejarErrores };
