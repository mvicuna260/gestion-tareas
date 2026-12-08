// Utilidades compartidas por las pruebas. Cada archivo de prueba lo importa antes que nada,
// para que las variables de entorno queden listas antes de cargar la app.
process.env.NODE_ENV = 'test'; // base de datos SQLite en memoria (ver src/config/database.js)
process.env.JWT_SECRET = 'secreto-solo-para-pruebas-con-mas-de-32-caracteres';
process.env.JWT_EXPIRES_IN = '1h';
process.env.RATE_LIMIT_GLOBAL = '10000'; // cada archivo hace muchas solicitudes; el límite de login sigue en 5

const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { sequelize, Usuario, Tarea, Subtarea } = require('../src/models');

const PASSWORD_PRUEBA = 'Clave1234';

// Borra y vuelve a crear todas las tablas de la base de datos en memoria
async function reiniciarBD() {
  await sequelize.sync({ force: true });
}

// Crea un usuario directo en la BD (así también se pueden crear admins) e inicia sesión con él
async function crearUsuarioConToken({ nombre = 'Usuario de prueba', email, rol = 'usuario' }) {
  const passwordHash = await bcrypt.hash(PASSWORD_PRUEBA, 4); // costo bajo solo para que las pruebas corran rápido
  const usuario = await Usuario.create({ nombre, email, passwordHash, rol });
  const respuesta = await request(app).post('/api/auth/login').send({ email, password: PASSWORD_PRUEBA });
  return { usuario, token: respuesta.body.token };
}

// Cabecera de autorización con el token
const conToken = (token) => ({ Authorization: `Bearer ${token}` });

// Evita que los console.warn / info / error de la app ensucien la salida de las pruebas.
// Devuelve los espías para poder revisar qué se registró.
function silenciarConsola() {
  return {
    warn: jest.spyOn(console, 'warn').mockImplementation(() => {}),
    info: jest.spyOn(console, 'info').mockImplementation(() => {}),
    error: jest.spyOn(console, 'error').mockImplementation(() => {}),
  };
}

module.exports = {
  request,
  app,
  sequelize,
  Usuario,
  Tarea,
  Subtarea,
  PASSWORD_PRUEBA,
  reiniciarBD,
  crearUsuarioConToken,
  conToken,
  silenciarConsola,
};
