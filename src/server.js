// Punto de entrada: carga el .env, conecta la base de datos y levanta el servidor.
// dotenv va primero porque los demás archivos leen process.env al cargarse.
require('dotenv').config({ quiet: true });

const fs = require('fs');
const path = require('path');
const app = require('./app');
const { rutaBD, conectarBD } = require('./config/database');

const PORT = process.env.PORT || 3000;

async function iniciar() {
  // La carpeta de la base de datos (data/) no se versiona: se crea si falta
  fs.mkdirSync(path.dirname(rutaBD), { recursive: true });

  await conectarBD();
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
