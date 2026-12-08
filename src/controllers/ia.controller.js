// Controlador de IA: "Desglosar tarea con IA".
// Devuelve sugerencias SIN guardar nada: la persona las revisa en la interfaz y solo las que confirme
// se guardan después con POST /api/tareas/:id/subtareas (revisión humana).
const { generarSubtareas, ErrorIA } = require('../services/ia.service');

// POST /api/tareas/:id/ia/desglosar (cargarTareaPropia ya dejó la tarea en req.tarea)
async function desglosar(req, res) {
  try {
    const { subtareas, prioridadSugerida, advertencias } = await generarSubtareas({
      titulo: req.tarea.titulo,
      descripcion: req.tarea.descripcion,
    });

    // Registro de uso: quién, qué tarea y cuántas sugerencias (sin el contenido)
    console.info(`[ia] Usuario ${req.usuario.id} desglosó la tarea ${req.tarea.id}: ${subtareas.length} sugerencias`);

    res.json({
      tareaId: req.tarea.id,
      sugerencias: subtareas,
      prioridadSugerida,
      advertencias,
      requiereConfirmacion: true,
    });
  } catch (error) {
    if (error instanceof ErrorIA) {
      // El detalle solo va a la consola; al cliente, un mensaje genérico
      console.error(`[ia] Falla al desglosar la tarea ${req.tarea.id}: ${error.message}`);
      return res.status(503).json({ error: 'El asistente de IA no está disponible en este momento. Intenta más tarde.' });
    }
    throw error; // cualquier otro error es un 500 (lo maneja error.middleware)
  }
}

module.exports = { desglosar };
