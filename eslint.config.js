// Configuración de ESLint (formato plano). Revisa errores comunes y, con eslint-plugin-security,
// patrones peligrosos (expresiones regulares lentas, eval, rutas de archivo armadas con datos externos...).
const js = require('@eslint/js');
const globals = require('globals');
const security = require('eslint-plugin-security');

module.exports = [
  { ignores: ['node_modules/', 'coverage/', 'data/'] },
  js.configs.recommended,
  security.configs.recommended,
  {
    // Backend y configuración: Node.js con CommonJS
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
  },
  {
    // Frontend: JavaScript del navegador
    files: ['public/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser },
    },
  },
  {
    // Pruebas: describe, it, expect, jest...
    files: ['tests/**/*.js'],
    languageOptions: {
      globals: { ...globals.jest },
    },
  },
];
