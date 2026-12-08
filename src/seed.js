// Crea el usuario administrador a partir de las variables de entorno (ADMIN_NOMBRE, ADMIN_EMAIL, ADMIN_PASSWORD).
// Uso: npm run seed. Se puede correr varias veces: si el usuario ya existe, no lo duplica.
require('dotenv').config({ quiet: true });

const bcrypt = require('bcryptjs');
const { crearCarpetaBD } = require('./config/database');
const { sequelize, Usuario } = require('./models');

const COSTO_BCRYPT = 10; // el mismo costo que usa el registro

async function crearAdministrador() {
  const nombre = (process.env.ADMIN_NOMBRE || 'Administrador').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    throw new Error('Define ADMIN_EMAIL y ADMIN_PASSWORD en el archivo .env');
  }
  // La misma regla que el registro: al menos 8 caracteres, una letra y un número
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('ADMIN_PASSWORD debe tener al menos 8 caracteres, una letra y un número');
  }

  crearCarpetaBD();
  await sequelize.sync();

  const existente = await Usuario.findOne({ where: { email } });
  if (existente) {
    if (existente.rol === 'admin') {
      console.log(`ℹ️  El administrador ${email} ya existe; no se cambió nada.`);
    } else {
      await existente.update({ rol: 'admin' });
      console.log(`✅ ${email} ya existía y ahora tiene rol admin.`);
    }
    return;
  }

  const passwordHash = await bcrypt.hash(password, COSTO_BCRYPT);
  await Usuario.create({ nombre, email, passwordHash, rol: 'admin' });
  console.log(`✅ Administrador creado: ${email}`);
}

crearAdministrador()
  .catch((error) => {
    console.error('❌ No se pudo crear el administrador:', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
