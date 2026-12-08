// Límites de solicitudes (express-rate-limit): frenan la fuerza bruta y el abuso de la API.
// Los máximos se pueden cambiar con variables de entorno opcionales (las pruebas las usan
// para no chocar entre sí); si no están, se usan los valores del enunciado.
const { rateLimit } = require('express-rate-limit');

const QUINCE_MINUTOS = 15 * 60 * 1000;

// Lee un número del .env; si no viene o no es válido, usa el valor por defecto
function leerLimite(valor, porDefecto) {
  const numero = Number.parseInt(valor, 10);
  return Number.isInteger(numero) && numero > 0 ? numero : porDefecto;
}

// Opciones comunes: ventana de 15 minutos y cabeceras estándar RateLimit-*
const opcionesBase = {
  windowMs: QUINCE_MINUTOS,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
};

// Toda la API (/api): 100 solicitudes cada 15 minutos por IP
const globalLimiter = rateLimit({
  ...opcionesBase,
  limit: leerLimite(process.env.RATE_LIMIT_GLOBAL, 100),
  message: { error: 'Demasiadas solicitudes. Intenta de nuevo en 15 minutos.' },
});

// Login: 5 intentos fallidos cada 15 minutos por IP (los exitosos no cuentan)
const loginLimiter = rateLimit({
  ...opcionesBase,
  limit: leerLimite(process.env.RATE_LIMIT_LOGIN, 5),
  skipSuccessfulRequests: true,
  message: { error: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en 15 minutos.' },
});

// IA: 10 solicitudes cada 15 minutos por usuario (cada llamada a la IA tiene un costo).
// Va después de verificarToken, así que se cuenta por id de usuario y no por IP.
const iaLimiter = rateLimit({
  ...opcionesBase,
  limit: leerLimite(process.env.RATE_LIMIT_IA, 10),
  keyGenerator: (req) => `usuario-${req.usuario.id}`,
  message: { error: 'Alcanzaste el límite de solicitudes al asistente de IA. Intenta de nuevo en 15 minutos.' },
});

module.exports = { globalLimiter, loginLimiter, iaLimiter };
