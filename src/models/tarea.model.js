// Modelo Tarea (tabla "tareas")
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

// Listas blancas: los únicos valores que aceptan estado y prioridad
const ESTADOS = ['pendiente', 'en_progreso', 'completada'];
const PRIORIDADES = ['baja', 'media', 'alta'];

const Tarea = sequelize.define(
  'Tarea',
  {
    titulo: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notNull: { msg: 'El título es obligatorio' },
        notEmpty: { msg: 'El título es obligatorio' },
        len: { args: [1, 100], msg: 'El título no puede superar los 100 caracteres' },
      },
    },
    descripcion: {
      type: DataTypes.TEXT,
      allowNull: true,
      validate: {
        len: { args: [0, 500], msg: 'La descripción no puede superar los 500 caracteres' },
      },
    },
    estado: {
      type: DataTypes.ENUM(...ESTADOS),
      allowNull: false,
      defaultValue: 'pendiente',
      // En SQLite un ENUM se guarda como TEXT sin restricción: isIn hace cumplir la lista blanca
      validate: { isIn: { args: [ESTADOS], msg: 'El estado no es válido' } },
    },
    prioridad: {
      type: DataTypes.ENUM(...PRIORIDADES),
      allowNull: false,
      defaultValue: 'media',
      validate: { isIn: { args: [PRIORIDADES], msg: 'La prioridad no es válida' } },
    },
    // Solo la fecha (AAAA-MM-DD), sin hora
    fechaLimite: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    // Dueño de la tarea (la relación con Usuario se define en models/index.js)
    usuarioId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  { tableName: 'tareas' }
);

module.exports = Tarea;
module.exports.ESTADOS = ESTADOS;
module.exports.PRIORIDADES = PRIORIDADES;
