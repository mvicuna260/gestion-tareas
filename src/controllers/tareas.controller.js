// Controlador de tareas: recibe la petición, usa el modelo y arma la respuesta.
// Todas las consultas pasan por el ORM (Sequelize), que siempre usa parámetros.
// Son funciones async: en Express 5, si una falla, el error llega solo al middleware de errores.
const { Tarea, Subtarea } = require('../models');

// Incluye las subtareas de cada tarea, ordenadas por id
const conSubtareas = { model: Subtarea, as: 'subtareas' };
const ordenSubtareas = [{ model: Subtarea, as: 'subtareas' }, 'id', 'ASC'];

// Toma del cuerpo solo los campos que una persona puede escribir en una tarea
function camposEditables(cuerpo = {}) {
  const { titulo, descripcion, estado, prioridad, fechaLimite } = cuerpo;
  return { titulo, descripcion, estado, prioridad, fechaLimite };
}

// GET /api/tareas?estado=&prioridad=
async function listar(req, res) {
  const { estado, prioridad } = req.query;
  const filtro = {};
  if (estado) filtro.estado = estado;
  if (prioridad) filtro.prioridad = prioridad;

  const tareas = await Tarea.findAll({
    where: filtro,
    include: [conSubtareas],
    order: [['id', 'DESC'], ordenSubtareas],
  });
  res.json({ total: tareas.length, tareas });
}

// GET /api/tareas/:id
async function obtener(req, res) {
  const tarea = await Tarea.findByPk(req.params.id, {
    include: [conSubtareas],
    order: [ordenSubtareas],
  });
  if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
  res.json({ tarea });
}

// POST /api/tareas
async function crear(req, res) {
  const tarea = await Tarea.create(camposEditables(req.body));
  res.status(201).json({ mensaje: 'Tarea creada', tarea });
}

// PUT /api/tareas/:id
async function actualizar(req, res) {
  const tarea = await Tarea.findByPk(req.params.id);
  if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
  await tarea.update(camposEditables(req.body));
  res.json({ mensaje: 'Tarea actualizada', tarea });
}

// DELETE /api/tareas/:id (sus subtareas se borran en cascada)
async function eliminar(req, res) {
  const tarea = await Tarea.findByPk(req.params.id);
  if (!tarea) return res.status(404).json({ error: 'Tarea no encontrada' });
  await tarea.destroy();
  res.json({ mensaje: 'Tarea eliminada' });
}

module.exports = { listar, obtener, crear, actualizar, eliminar };
