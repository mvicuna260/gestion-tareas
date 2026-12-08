// Controlador de tareas: recibe la petición, usa el modelo y arma la respuesta.
// Todas las consultas pasan por el ORM (Sequelize), que siempre usa parámetros.
// Son funciones async: en Express 5, si una falla, el error llega solo al middleware de errores.
// Los datos se toman con matchedData(): solo los campos que pasaron por las reglas de validación,
// ya limpios. Cualquier otro campo del body (usuarioId, id, rol...) se ignora.
const { matchedData } = require('express-validator');
const { Tarea, Subtarea, Usuario } = require('../models');

// Incluye las subtareas de cada tarea (ordenadas por id) y el nombre de su dueño
const conSubtareas = { model: Subtarea, as: 'subtareas' };
const conPropietario = { model: Usuario, as: 'propietario', attributes: ['id', 'nombre'] };
const ordenSubtareas = [{ model: Subtarea, as: 'subtareas' }, 'id', 'ASC'];

// GET /api/tareas?estado=&prioridad=
async function listar(req, res) {
  const { estado, prioridad } = matchedData(req, { locations: ['query'] });
  const filtro = {};
  if (estado) filtro.estado = estado;
  if (prioridad) filtro.prioridad = prioridad;
  // Un usuario ve solo sus tareas; el admin ve las de todos
  if (req.usuario.rol !== 'admin') filtro.usuarioId = req.usuario.id;

  const tareas = await Tarea.findAll({
    where: filtro,
    include: [conSubtareas, conPropietario],
    order: [['id', 'DESC'], ordenSubtareas],
  });
  res.json({ total: tareas.length, tareas });
}

// GET /api/tareas/:id (cargarTareaPropia ya revisó que exista y que se pueda ver)
async function obtener(req, res) {
  const tarea = await Tarea.findByPk(req.tarea.id, {
    include: [conSubtareas, conPropietario],
    order: [ordenSubtareas],
  });
  res.json({ tarea });
}

// POST /api/tareas
async function crear(req, res) {
  // El dueño es quien está autenticado, nunca un usuarioId que venga en el body
  const datos = matchedData(req, { locations: ['body'] });
  const tarea = await Tarea.create({ ...datos, usuarioId: req.usuario.id });
  res.status(201).json({ mensaje: 'Tarea creada', tarea });
}

// PUT /api/tareas/:id
async function actualizar(req, res) {
  const cambios = matchedData(req, { locations: ['body'] }); // solo los campos que vinieron
  await req.tarea.update(cambios);
  res.json({ mensaje: 'Tarea actualizada', tarea: req.tarea });
}

// DELETE /api/tareas/:id (sus subtareas se borran en cascada)
async function eliminar(req, res) {
  await req.tarea.destroy();
  res.json({ mensaje: 'Tarea eliminada' });
}

module.exports = { listar, obtener, crear, actualizar, eliminar };
