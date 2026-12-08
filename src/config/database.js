// Conexión a la base de datos SQLite.
// La ruta del archivo viene del .env (DB_STORAGE); la carpeta la crea server.js.
const sqlite3 = require('sqlite3');

const rutaBD = process.env.DB_STORAGE || './data/tareas.sqlite';

// La conexión se abre en conectarBD(), no al importar el archivo:
// así server.js decide cuándo conectarse y puede esperar a que termine.
let db = null;

// Abre la base de datos y crea la tabla "tareas" si no existe.
// Devuelve una promesa para que server.js levante el servidor solo cuando la BD esté lista.
function conectarBD() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(rutaBD, (errorConexion) => {
      if (errorConexion) return reject(errorConexion);

      db.run(
        `CREATE TABLE IF NOT EXISTS tareas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          titulo TEXT NOT NULL,
          descripcion TEXT,
          estado TEXT DEFAULT 'pendiente'
        )`,
        (errorTabla) => (errorTabla ? reject(errorTabla) : resolve())
      );
    });
  });
}

// Entrega la conexión abierta por conectarBD() a los controladores
function obtenerBD() {
  return db;
}

module.exports = { rutaBD, conectarBD, obtenerBD };
