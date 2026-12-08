// 1. Cargamos las variables de entorno
require('dotenv').config();

// 2. Importamos Express y creamos la app
const express = require('express');
const app = express();

// 3. Middleware para que el servidor entienda JSON
app.use(express.json());

// 4. Conectamos las rutas de tareas
const tareasRoutes = require('./routes/tareas.routes');
app.use('/api/tareas', tareasRoutes);

// ============================================================
// 5. MIDDLEWARE GLOBAL DE MANEJO DE ERRORES 
// ============================================================
// IMPORTANTE: Debe tener 4 parámetros (err, req, res, next) para que Express lo reconozca como manejador de errores.

app.use((err, req, res, next) => {
    console.error('❌ Error interno detectado:', err.stack);
    // Al cliente solo le devolvemos un mensaje genérico, sin detalles técnicos
    res.status(500).json({ 
        error: 'Ocurrió un error interno en el servidor. Por favor, intente más tarde.' 
    });
});

// ============================================================
// 6. Levantamos el servidor (SIEMPRE AL FINAL)
// ============================================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
});