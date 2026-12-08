const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Conectamos o creamos el archivo de la base de datos
const db = new sqlite3.Database(process.env.DB_FILE || './tareas.db', (err) => {
    if (err) {
        console.error('Error al conectar a la base de datos:', err.message);
    } else {
        console.log('✅ Conectado a la base de datos SQLite.');
        
        // Creamos la tabla 'tareas' si no existe
        db.run(`CREATE TABLE IF NOT EXISTS tareas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            titulo TEXT NOT NULL,
            descripcion TEXT,
            estado TEXT DEFAULT 'pendiente'
        )`, (err) => {
            if (err) {
                console.error('Error al crear la tabla:', err.message);
            } else {
                console.log('✅ Tabla "tareas" lista.');
            }
        });
    }
});

// Exportamos la conexión para usarla en otros archivos
module.exports = db;