// Controlador de subtareas. cargarTareaPropia / cargarSubtareaPropia ya revisaron el permiso.
const { matchedData } = require('express-validator');
const { Subtarea } = require('../models');

// POST /api/tareas/:id/subtareas: guarda las subtareas que la persona confirmó
// (escritas por ella o sugeridas por la IA y revisadas en la interfaz)
async function crear(req, res) {
  const { subtareas } = matchedData(req, { locations: ['body'] });

  // Se arma cada registro campo por campo: cualquier otra propiedad del body (tareaId, id...) se descarta
  const registros = subtareas.map((subtarea) => ({
    titulo: subtarea.titulo,
    generadaPorIA: subtarea.generadaPorIA === true,
    tareaId: req.tarea.id,
  }));

  const creadas = await Subtarea.bulkCreate(registros, { validate: true });
  res.status(201).json({ mensaje: 'Subtareas guardadas', subtareas: creadas });
}

// PATCH /api/subtareas/:id: marcar como completada o cambiar el título
async function actualizar(req, res) {
  const cambios = matchedData(req, { locations: ['body'] }); // solo titulo y/o completada
  await req.subtarea.update(cambios);
  res.json({ subtarea: req.subtarea });
}

// DELETE /api/subtareas/:id
async function eliminar(req, res) {
  await req.subtarea.destroy();
  res.json({ mensaje: 'Subtarea eliminada' });
}

module.exports = { crear, actualizar, eliminar };
