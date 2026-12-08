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

router.get('/', ctrl.listar);
router.patch('/:id/rol', cambiarRolRules, validar, ctrl.cambiarRol);

module.exports = router;
