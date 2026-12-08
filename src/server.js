// Punto de entrada: carga el .env, prepara la base de datos y levanta el servidor.
// dotenv va primero porque los demás archivos leen process.env al cargarse.
require('dotenv').config({ quiet: true });

const app = require('./app');
const { sequelize, rutaBD, crearCarpetaBD } = require('./config/database');
require('./models'); // registra los modelos y sus asociaciones antes de sincronizar

const PORT = process.env.PORT || 3000;

async function iniciar() {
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
