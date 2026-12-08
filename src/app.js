// Configura Express: middlewares globales, rutas y manejo de errores.
// Exporta la app sin levantar el servidor, para que las pruebas puedan usarla directamente.
const express = require('express');
const rutas = require('./routes');
const { rutaNoEncontrada, manejarErrores } = require('./middlewares/error.middleware');

const app = express();

// Permite leer el cuerpo de las peticiones en formato JSON
app.use(express.json());

// Todas las rutas de la API cuelgan de /api
app.use('/api', rutas);

// Estos dos van al final: primero la ruta inexistente y después el manejador de errores
app.use(rutaNoEncontrada);
app.use(manejarErrores);

module.exports = app;
