// Controlador de tareas: recibe la petición, consulta la base de datos y arma la respuesta.
// Las consultas usan parámetros (?) para que lo que escribe el usuario nunca se mezcle con el SQL.
const { obtenerBD } = require('../config/database');

// Estados que acepta una tarea
const ESTADOS_PERMITIDOS = ['pendiente', 'completada'];

// GET /api/tareas: lista todas las tareas
exports.listar = (req, res, next) => {
  obtenerBD().all('SELECT * FROM tareas', [], (err, filas) => {
    if (err) return next(err); // el middleware de errores responde el 500 genérico
    res.json(filas);
  });
};

// POST /api/tareas: crea una tarea
exports.crear = (req, res, next) => {
  // Si la petición llega sin cuerpo, req.body es undefined en Express 5
  const { titulo, descripcion } = req.body ?? {};

  // Validación 1: que el título exista y no esté vacío
  if (!titulo || titulo.trim() === '') {
    return res.status(400).json({ error: 'El campo título es obligatorio y no puede estar vacío' });
  }

  // Validación 2 (seguridad): evitar textos gigantes que puedan saturar la BD
  if (titulo.length > 100) {
    return res.status(400).json({ error: 'El título no puede exceder los 100 caracteres' });
  }

  const sql = 'INSERT INTO tareas (titulo, descripcion) VALUES (?, ?)';

  // function (no flecha) porque sqlite3 deja el id insertado en this.lastID
  obtenerBD().run(sql, [titulo, descripcion], function (err) {
    // Corrección: antes se llamaba a next sin recibirlo como parámetro
    if (err) return next(err);
    res.status(201).json({
      mensaje: 'Tarea creada exitosamente',
      tarea: { id: this.lastID, titulo, descripcion, estado: 'pendiente' },
    });
  });
};

// PUT /api/tareas/:id: actualiza una tarea
exports.actualizar = (req, res, next) => {
  const { id } = req.params;
  const { titulo, descripcion, estado } = req.body ?? {};

  if (!titulo || titulo.trim() === '') {
    return res.status(400).json({ error: 'El título es obligatorio para actualizar' });
  }

  // Validación estricta del estado
  if (estado && !ESTADOS_PERMITIDOS.includes(estado)) {
    return res.status(400).json({ error: 'El estado debe ser "pendiente" o "completada"' });
  }

  const sql = 'UPDATE tareas SET titulo = ?, descripcion = ?, estado = ? WHERE id = ?';

  obtenerBD().run(sql, [titulo, descripcion, estado, id], function (err) {
    if (err) return next(err);
    // this.changes indica cuántas filas se modificaron: 0 significa que el id no existe
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    res.json({ mensaje: 'Tarea actualizada correctamente' });
  });
};

// DELETE /api/tareas/:id: elimina una tarea
exports.eliminar = (req, res, next) => {
  const { id } = req.params;

  obtenerBD().run('DELETE FROM tareas WHERE id = ?', [id], function (err) {
    if (err) return next(err);
    // Si no se borró nada, es porque el id no existía
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Tarea no encontrada' });
    }
    res.json({ mensaje: 'Tarea eliminada correctamente' });
  });
};
