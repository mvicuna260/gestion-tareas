// Rutas de administración de usuarios. Se montan en /api/usuarios desde routes/index.js.
const express = require('express');
const ctrl = require('../controllers/usuarios.controller');
const { cambiarRolRules } = require('../validators/usuario.validator');
const validar = require('../middlewares/validar.middleware');
const { verificarToken } = require('../middlewares/auth.middleware');
const { autorizarRoles } = require('../middlewares/roles.middleware');

const router = express.Router();

// Todas las rutas exigen token y rol admin
router.use(verificarToken, autorizarRoles('admin'));

/**
 * @openapi
 * /usuarios:
 *   get:
 *     tags: [Usuarios]
 *     summary: Lista todos los usuarios (solo admin)
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Usuarios registrados, sin passwordHash
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 total: { type: integer, example: 2 }
 *                 usuarios:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Usuario' }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 */
router.get('/', ctrl.listar);
/**
 * @openapi
 * /usuarios/{id}/rol:
 *   patch:
 *     tags: [Usuarios]
 *     summary: Cambia el rol de un usuario (solo admin)
 *     description: Un admin no puede quitarse a sí mismo el rol de administrador.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - $ref: '#/components/parameters/Id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [rol]
 *             properties:
 *               rol: { type: string, enum: [admin, usuario], example: admin }
 *     responses:
 *       200:
 *         description: Rol actualizado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 mensaje: { type: string, example: Rol actualizado }
 *                 usuario: { $ref: '#/components/schemas/Usuario' }
 *       400:
 *         description: Datos inválidos, o el admin intenta quitarse su propio rol
 *         content:
 *           application/json:
 *             examples:
 *               rolInvalido:
 *                 summary: Rol fuera de la lista
 *                 value: { error: Datos inválidos, detalles: [{ campo: rol, mensaje: 'El rol debe ser "admin" o "usuario"' }] }
 *               autodegradacion:
 *                 summary: El admin intenta quitarse su rol
 *                 value: { error: No puedes quitarte a ti mismo el rol de administrador }
 *       401: { $ref: '#/components/responses/NoAutenticado' }
 *       403: { $ref: '#/components/responses/SinPermiso' }
 *       404:
 *         description: El usuario no existe
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *             example: { error: Usuario no encontrado }
 */
router.patch('/:id/rol', cambiarRolRules, validar, ctrl.cambiarRol);

module.exports = router;
