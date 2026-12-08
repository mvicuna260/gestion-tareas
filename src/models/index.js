// Reúne los modelos y define cómo se relacionan entre sí (asociaciones)
const { sequelize } = require('../config/database');
const Usuario = require('./usuario.model');
const Tarea = require('./tarea.model');
const Subtarea = require('./subtarea.model');

// Un usuario tiene muchas tareas; si se borra el usuario, se borran sus tareas
Usuario.hasMany(Tarea, { foreignKey: 'usuarioId', as: 'tareas', onDelete: 'CASCADE' });
Tarea.belongsTo(Usuario, { foreignKey: 'usuarioId', as: 'propietario' });

// Una tarea tiene muchas subtareas; si se borra la tarea, se borran sus subtareas
Tarea.hasMany(Subtarea, { foreignKey: 'tareaId', as: 'subtareas', onDelete: 'CASCADE' });
Subtarea.belongsTo(Tarea, { foreignKey: 'tareaId' });

module.exports = { sequelize, Usuario, Tarea, Subtarea };
