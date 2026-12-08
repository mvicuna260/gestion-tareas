// Rutas de autenticación. Se montan en /api/auth desde routes/index.js.
const express = require('express');
const ctrl = require('../controllers/auth.controller');
const { registroRules, loginRules } = require('../validators/auth.validator');
const validar = require('../middlewares/validar.middleware');
const { verificarToken } = require('../middlewares/auth.middleware');
const { loginLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

/**
 * @openapi
 * /auth/registro:
 *   post:
 *     tags: [Autenticación]
 *     summary: Crea una cuenta nueva (siempre con rol usuario)
 *     description: Si el body trae "rol", se ignora. La contraseña debe tener al menos 8 caracteres, una letra y un número.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nombre, email, password]
 *             properties:
 *               nombre: { type: string, maxLength: 60, example: Ana Pérez }
 *               email: { type: string, format: email, maxLength: 120, example: ana@ejemplo.cl }
 *               password: { type: string, format: password, minLength: 8, maxLength: 72, example: Clave1234 }
 *     responses:
 *       201:
 *         description: Usuario registrado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje: { type: string, example: Usuario registrado }
 *                 usuario: { $ref: '#/components/schemas/Usuario' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       409:
 *         description: El email ya está registrado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: El email ya está registrado }
 *       429: { $ref: '#/components/responses/DemasiadasSolicitudes' }
 */
router.post('/registro', registroRules, validar, ctrl.registrar);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Autenticación]
 *     summary: Inicia sesión y entrega un JWT
 *     description: Máximo 5 intentos fallidos cada 15 minutos por IP. Un email inexistente y una contraseña incorrecta responden lo mismo.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email, example: ana@ejemplo.cl }
 *               password: { type: string, format: password, example: Clave1234 }
 *     responses:
 *       200:
 *         description: Sesión iniciada
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token: { type: string, example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... }
 *                 usuario: { $ref: '#/components/schemas/Usuario' }
 *       400: { $ref: '#/components/responses/DatosInvalidos' }
 *       401:
 *         description: Email o contraseña incorrectos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: Credenciales inválidas }
 *       429:
 *         description: Demasiados intentos fallidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: Demasiados intentos de inicio de sesión. Intenta de nuevo en 15 minutos. }
 */
router.post('/login', loginLimiter, loginRules, validar, ctrl.iniciarSesion);

/**
 * @openapi
 * /auth/perfil:
 *   get:
 *     tags: [Autenticación]
 *     summary: Devuelve el usuario de la sesión actual
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Usuario autenticado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 usuario: { $ref: '#/components/schemas/Usuario' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 */
router.get('/perfil', verificarToken, ctrl.perfil);

module.exports = router;
