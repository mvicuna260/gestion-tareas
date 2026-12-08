// Controlador de autenticación: registro, inicio de sesión y perfil
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { matchedData } = require('express-validator');
const { Usuario } = require('../models');

// Costo de bcrypt: 2^10 rondas. Hace lento probar contraseñas por fuerza bruta.
const COSTO_BCRYPT = 10;

// Hash de una contraseña que nadie tiene. Si el email no existe, se compara contra este hash
// para que la respuesta tarde lo mismo y no delate qué emails están registrados.
const HASH_FALSO = bcrypt.hashSync('contraseña-que-no-pertenece-a-nadie-123', COSTO_BCRYPT);

// POST /api/auth/registro
async function registrar(req, res) {
  // matchedData() entrega solo los campos validados: si el body trae "rol", se ignora
  const { nombre, email, password } = matchedData(req);

  const existente = await Usuario.findOne({ where: { email } });
  if (existente) {
    return res.status(409).json({ error: 'El email ya está registrado' });
  }

  const passwordHash = await bcrypt.hash(password, COSTO_BCRYPT);
  // El rol se fija aquí: quien se registra siempre es "usuario" (protección contra asignación masiva)
  const usuario = await Usuario.create({ nombre, email, passwordHash, rol: 'usuario' });

  res.status(201).json({ mensaje: 'Usuario registrado', usuario });
}

// POST /api/auth/login
async function iniciarSesion(req, res) {
  const { email, password } = matchedData(req);

  // Único lugar donde se lee el hash de la contraseña
  const usuario = await Usuario.scope('conPassword').findOne({ where: { email } });
  const passwordCorrecta = await bcrypt.compare(password, usuario ? usuario.passwordHash : HASH_FALSO);

  // Email inexistente o contraseña incorrecta: misma respuesta, para no dar pistas
  if (!usuario || !passwordCorrecta) {
    console.warn(`[auth] Inicio de sesión fallido para ${email} desde ${req.ip}`);
    return res.status(401).json({ error: 'Credenciales inválidas' });
  }

  // El token lleva solo el id y el rol; nunca datos sensibles
  const token = jwt.sign({ id: usuario.id, rol: usuario.rol }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  });

  res.json({ token, usuario }); // toJSON() del modelo quita el passwordHash
}

// GET /api/auth/perfil (verificarToken ya dejó al usuario en req.usuario)
function perfil(req, res) {
  res.json({ usuario: req.usuario });
}

module.exports = { registrar, iniciarSesion, perfil };
