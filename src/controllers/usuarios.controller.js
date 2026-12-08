// Controlador de administración de usuarios (solo admin: ver routes/usuarios.routes.js)
const { matchedData } = require('express-validator');
const { Usuario } = require('../models');

// GET /api/usuarios
async function listar(req, res) {
  // El defaultScope del modelo ya excluye passwordHash
  const usuarios = await Usuario.findAll({ order: [['id', 'ASC']] });
  res.json({ total: usuarios.length, usuarios });
}

// PATCH /api/usuarios/:id/rol
async function cambiarRol(req, res) {
  const { id, rol } = matchedData(req);

  // Evita que el sistema quede sin administrador por error
  if (id === req.usuario.id && rol !== 'admin') {
    return res.status(400).json({ error: 'No puedes quitarte a ti mismo el rol de administrador' });
  }

  const usuario = await Usuario.findByPk(id);
  if (!usuario) return res.status(404).json({ error: 'Usuario no encontrado' });

  await usuario.update({ rol });
  console.info(`[admin] Usuario ${req.usuario.id} cambió el rol del usuario ${id} a "${rol}"`);
  res.json({ mensaje: 'Rol actualizado', usuario });
}

module.exports = { listar, cambiarRol };
