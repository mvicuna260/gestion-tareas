// Autenticación: comprueba el JWT que llega en la cabecera Authorization: Bearer <token>
const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');

async function verificarToken(req, res, next) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const usuario = await Usuario.findByPk(payload.id); // el rol se lee desde la BD, no desde el token
    if (!usuario) return res.status(401).json({ error: 'Token inválido o expirado' });
    req.usuario = usuario;
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

module.exports = { verificarToken };
