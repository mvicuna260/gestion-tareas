// Importamos la conexión a la base de datos que creamos en el paso anterior
const db = require('../database');

// 1. CREAR UNA TAREA (POST) - ACTUALIZADO
exports.crearTarea = (req, res) => {
    const { titulo, descripcion } = req.body;

    // Validación 1: Que el título exista y no esté vacío
    if (!titulo || titulo.trim() === '') {
        return res.status(400).json({ error: 'El campo título es obligatorio y no puede estar vacío' });
    }
    
    // Validación 2 (Seguridad): Evitar textos gigantes que puedan saturar la BD
    if (titulo.length > 100) {
        return res.status(400).json({ error: 'El título no puede exceder los 100 caracteres' });
    }

    const sql = `INSERT INTO tareas (titulo, descripcion) VALUES (?, ?)`;
    
    db.run(sql, [titulo, descripcion], function(err) {
        if (err) {
            // Enviamos el error al middleware global
            return next(err); 
        }
        res.status(201).json({ 
            mensaje: 'Tarea creada exitosamente',
            tarea: { id: this.lastID, titulo, descripcion, estado: 'pendiente' } 
        });
    });
};

// 2. OBTENER TODAS LAS TAREAS (GET)
exports.obtenerTareas = (req, res) => {
    db.all(`SELECT * FROM tareas`, [], (err, filas) => {
        if (err) {
            return res.status(500).json({ error: 'Error al obtener las tareas' });
        }
        // Devolvemos un arreglo con todas las tareas
        res.json(filas);
    });
};

// 3. ACTUALIZAR UNA TAREA (PUT) - ACTUALIZADO
exports.actualizarTarea = (req, res, next) => {
    const { id } = req.params; 
    const { titulo, descripcion, estado } = req.body; 

    if (!titulo || titulo.trim() === '') {
        return res.status(400).json({ error: 'El título es obligatorio para actualizar' });
    }

    // Validación estricta del estado
    const estadosPermitidos = ['pendiente', 'completada'];
    if (estado && !estadosPermitidos.includes(estado)) {
        return res.status(400).json({ error: 'El estado debe ser "pendiente" o "completada"' });
    }

    const sql = `UPDATE tareas SET titulo = ?, descripcion = ?, estado = ? WHERE id = ?`;
    
    db.run(sql, [titulo, descripcion, estado, id], function(err) {
        if (err) {
            return next(err); // Al middleware global
        }
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Tarea no encontrada' });
        }
        res.json({ mensaje: 'Tarea actualizada correctamente' });
    });
};

// 4. ELIMINAR UNA TAREA (DELETE)
exports.eliminarTarea = (req, res) => {
    const { id } = req.params;

    db.run(`DELETE FROM tareas WHERE id = ?`, id, function(err) {
        if (err) {
            return res.status(500).json({ error: 'Error al eliminar la tarea' });
        }
        // Si no se borró nada, es porque el ID no existía
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Tarea no encontrada' });
        }
        res.json({ mensaje: 'Tarea eliminada correctamente' });
    });
};