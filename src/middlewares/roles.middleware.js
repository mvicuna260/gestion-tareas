// Autorización por rol: deja pasar solo a los roles indicados. Va después de verificarToken.
// Uso: router.use(verificarToken, autorizarRoles('admin'))
const autorizarRoles = (...roles) => (req, res, next) => {
  if (roles.includes(req.usuario.rol)) return next();

  // Se registra el intento sin datos sensibles (ni token ni contraseña)
  console.warn(`[acceso] Denegado por rol: usuario ${req.usuario.id} (${req.usuario.rol}) en ${req.method} ${req.originalUrl}`);
  return res.status(403).json({ error: 'No tienes permisos para realizar esta acción' });
};

module.exports = { autorizarRoles };
