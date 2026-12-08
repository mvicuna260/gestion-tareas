// Modelo Subtarea (tabla "subtareas"): pasos de una tarea, escritos por una persona o sugeridos por la IA
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Subtarea = sequelize.define(
  'Subtarea',
  {
    titulo: {
      type: DataTypes.STRING(120),
      allowNull: false,
      validate: {
        notNull: { msg: 'El título de la subtarea es obligatorio' },
        notEmpty: { msg: 'El título de la subtarea es obligatorio' },
        len: { args: [1, 120], msg: 'El título de la subtarea no puede superar los 120 caracteres' },
      },
    },
    completada: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    // Marca las subtareas que sugirió la IA y que una persona confirmó
    generadaPorIA: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    // Tarea a la que pertenece (la relación se define en models/index.js)
    tareaId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  { tableName: 'subtareas' }
);

module.exports = Subtarea;
