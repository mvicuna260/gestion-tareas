// Instancia de Sequelize (el ORM) conectada a SQLite.
// Sequelize traduce los métodos de los modelos (findAll, create, update...) a SQL con parámetros,
// así que en el proyecto no se escribe SQL a mano.
const fs = require('fs');
const path = require('path');
const { Sequelize } = require('sequelize');

// En las pruebas se usa una base de datos en memoria: es rápida y se borra al terminar
const esPrueba = process.env.NODE_ENV === 'test';
const rutaBD = esPrueba ? ':memory:' : process.env.DB_STORAGE || './data/tareas.sqlite';

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: rutaBD,
  logging: false, // no muestra cada consulta SQL en la consola
});

// La carpeta de la base de datos (data/) no se versiona: se crea si falta
function crearCarpetaBD() {
  if (rutaBD !== ':memory:') {
    // La ruta viene del .env (configuración del servidor), nunca de una petición
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    fs.mkdirSync(path.dirname(rutaBD), { recursive: true });
  }
}

module.exports = { sequelize, rutaBD, crearCarpetaBD };
