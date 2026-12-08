// Configura Express: middlewares globales de seguridad, rutas y manejo de errores.
// Exporta la app sin levantar el servidor, para que las pruebas puedan usarla directamente.
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const especificacionAPI = require('./config/swagger');
const rutas = require('./routes');
const { globalLimiter } = require('./middlewares/rateLimit.middleware');
const { rutaNoEncontrada, manejarErrores } = require('./middlewares/error.middleware');

const app = express();

// Helmet agrega cabeceras de seguridad (Content-Security-Policy, X-Content-Type-Options...)
// y quita X-Powered-By. La CSP por defecto incluye default-src 'self' y no permite scripts inline.
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // La app se usa en http://localhost: no se fuerza HTTPS en los recursos
        'upgrade-insecure-requests': null,
      },
    },
  })
);

// CORS: solo el origen configurado puede llamar a la API desde otro sitio.
// Sin CORS_ORIGIN no se permite ningún origen externo (el frontend propio es del mismo origen).
app.use(cors({ origin: process.env.CORS_ORIGIN || false }));

// Lee el cuerpo JSON y rechaza los mayores a 10 kb (413)
app.use(express.json({ limit: '10kb' }));

// Vista: la interfaz web (public/index.html, styles.css y app.js) como archivos estáticos
app.use(express.static(path.join(__dirname, '..', 'public')));

// Documentación interactiva (Swagger UI). Va antes del límite global para que abrir
// la documentación no gaste el cupo de solicitudes a la API.
app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(especificacionAPI, { customSiteTitle: 'Documentación · API de Gestión de Tareas' })
);

// Todas las rutas de la API cuelgan de /api, con el límite global de solicitudes
app.use('/api', globalLimiter, rutas);

// Estos dos van al final: primero la ruta inexistente y después el manejador de errores
app.use(rutaNoEncontrada);
app.use(manejarErrores);

module.exports = app;
