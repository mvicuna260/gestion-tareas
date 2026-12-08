const express = require('express');
const router = express.Router();

// Importamos el controlador que acabamos de crear
const tareasController = require('../controllers/tareas.controller');

// Definimos las rutas y las conectamos con su función correspondiente
router.post('/', tareasController.crearTarea);
router.get('/', tareasController.obtenerTareas);
router.put('/:id', tareasController.actualizarTarea);
router.delete('/:id', tareasController.eliminarTarea);

module.exports = router;