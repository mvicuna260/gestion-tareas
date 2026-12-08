// Control de propiedad: un usuario solo puede tocar sus propias tareas y subtareas; el admin, todas.
// Va después de verificarToken. Si el acceso es válido, deja el registro en req para el controlador.
const { Tarea, Subtarea } = require('../models');

// ¿El usuario autenticado es el dueño o es admin?
function puedeAcceder(usuario, usuarioIdDueno) {
  return usuarioIdDueno === usuario.id || usuario.rol === 'admin';
}

// Responde 403 y deja registro del intento (sin datos sensibles)
function denegarAcceso(req, res, recurso) {
  console.warn(`[acceso] Denegado: usuario ${req.usuario.id} intentó ${req.method} sobre ${recurso} ${req.params.id} de otro usuario`);
  return res.status(403).json({ error: 'No tienes permisos para realizar esta acción' });
}

// Para las rutas /api/tareas/:id
async function cargarTareaPropia(req, res, next) {
  const tarea = await Tarea.findByPk(req.params.id);
  if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
  if (!puedeAcceder(req.usuario, tarea.usuarioId)) return denegarAcceso(req, res, 'la tarea');

  req.tarea = tarea;
  next();
}

// Para las rutas /api/subtareas/:id: el dueño se revisa en la tarea padre
async function cargarSubtareaPropia(req, res, next) {
  const subtarea = await Subtarea.findByPk(req.params.id);
  if (!subtarea) return res.status(404).json({ error: 'Subtarea no encontrada' });

  const tareaPadre = await subtarea.getTarea();
  if (!puedeAcceder(req.usuario, tareaPadre.usuarioId)) return denegarAcceso(req, res, 'la subtarea');

  req.subtarea = subtarea;
  next();
}

module.exports = { cargarTareaPropia, cargarSubtareaPropia };
