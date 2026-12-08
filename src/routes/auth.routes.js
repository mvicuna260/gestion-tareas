// Rutas de autenticación. Se montan en /api/auth desde routes/index.js.
const express = require('express');
const ctrl = require('../controllers/auth.controller');
const { registroRules, loginRules } = require('../validators/auth.validator');
const validar = require('../middlewares/validar.middleware');
const { verificarToken } = require('../middlewares/auth.middleware');
const { loginLimiter } = require('../middlewares/rateLimit.middleware');

const router = express.Router();

router.post('/registro', registroRules, validar, ctrl.registrar);
router.post('/login', loginLimiter, loginRules, validar, ctrl.iniciarSesion);
router.get('/perfil', verificarToken, ctrl.perfil);

module.exports = router;
