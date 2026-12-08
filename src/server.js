// Punto de entrada: carga el .env, prepara la base de datos y levanta el servidor.
// dotenv va primero porque los demás archivos leen process.env al cargarse.
require('dotenv').config({ quiet: true });

const app = require('./app');
const { sequelize, rutaBD, crearCarpetaBD } = require('./config/database');
require('./models'); // registra los modelos y sus asociaciones antes de sincronizar

const PORT = process.env.PORT || 3000;

// Con un secreto débil o conocido, cualquiera podría firmar tokens válidos: mejor no arrancar
function validarJwtSecret() {
  if (process.env.NODE_ENV === 'test') return;
  const secreto = process.env.JWT_SECRET || '';
  if (secreto.length < 32 || secreto.startsWith('reemplazar')) {
    throw new Error(
      'JWT_SECRET falta, es el valor de ejemplo o tiene menos de 32 caracteres. Defínelo en .env (ver .env.example).'
    );
  }
}

async function iniciar() {
  validarJwtSecret();
  crearCarpetaBD();
  await sequelize.authenticate(); // comprueba que se puede abrir la base de datos
  await sequelize.sync(); // crea las tablas que falten a partir de los modelos
  console.log(`✅ Base de datos lista en ${rutaBD}`);

  // En Express 5, si el puerto está ocupado el error llega a este callback
  app.listen(PORT, (error) => {
    if (error) {
      console.error(`❌ No se pudo usar el puerto ${PORT}:`, error.message);
      process.exit(1);
    }
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  });
}

iniciar().catch((error) => {
  console.error('❌ No se pudo iniciar el servidor:', error.message);
  process.exit(1);
});
