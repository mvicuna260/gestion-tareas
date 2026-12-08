// Modelo Usuario (tabla "usuarios")
const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Usuario = sequelize.define(
  'Usuario',
  {
    nombre: {
      type: DataTypes.STRING(60),
      allowNull: false,
      validate: {
        notNull: { msg: 'El nombre es obligatorio' },
        notEmpty: { msg: 'El nombre es obligatorio' },
      },
    },
    email: {
      type: DataTypes.STRING(120),
      allowNull: false,
      unique: true,
      validate: {
        notNull: { msg: 'El email es obligatorio' },
        isEmail: { msg: 'El email no es válido' },
      },
    },
    // Nunca se guarda la contraseña: solo su hash de bcrypt
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    rol: {
      type: DataTypes.ENUM('admin', 'usuario'),
      allowNull: false,
      defaultValue: 'usuario',
      // En SQLite un ENUM se guarda como TEXT sin restricción: isIn hace cumplir la lista blanca
      validate: { isIn: { args: [['admin', 'usuario']], msg: 'El rol no es válido' } },
    },
  },
  {
    tableName: 'usuarios',
    // Por defecto, ninguna consulta trae el hash de la contraseña
    defaultScope: {
      attributes: { exclude: ['passwordHash'] },
    },
    // El login es el único lugar que necesita el hash: Usuario.scope('conPassword')
    scopes: {
      conPassword: {
        attributes: { include: ['passwordHash'] },
      },
    },
  }
);

// Segunda barrera: aunque un usuario se haya cargado con el hash (al crearlo o en el login),
// al convertirlo a JSON para la respuesta el hash se quita.
Usuario.prototype.toJSON = function () {
  const datos = { ...this.get() };
  delete datos.passwordHash;
  return datos;
};

module.exports = Usuario;
