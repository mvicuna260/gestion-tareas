// Documentación OpenAPI 3 de la API. swagger-jsdoc junta esta definición base
// (información, esquemas, seguridad y respuestas comunes) con los comentarios @openapi
// de cada archivo de rutas. app.js la publica con swagger-ui-express en /api/docs.
const path = require('path');
const swaggerJsdoc = require('swagger-jsdoc');
const { version } = require('../../package.json');

// Respuesta de error con un ejemplo concreto (todas comparten el esquema Error)
const respuestaError = (descripcion, mensaje) => ({
  description: descripcion,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/Error' },
      example: { error: mensaje },
    },
  },
});

const definicion = {
  openapi: '3.0.3',
  info: {
    title: 'API de Gestión de Tareas',
    version,
    description:
      'API REST para gestionar tareas y subtareas, con autenticación JWT, roles (admin y usuario) ' +
      'y un asistente de IA que sugiere cómo dividir una tarea.\n\n' +
      'Para probar las rutas protegidas: inicia sesión en **POST /auth/login**, copia el `token` ' +
      'y pégalo en el botón **Authorize** (sin escribir "Bearer").',
  },
  servers: [{ url: '/api', description: 'Servidor actual' }],
  tags: [
    { name: 'Salud', description: 'Estado del servicio' },
    { name: 'Autenticación', description: 'Registro, inicio de sesión y perfil' },
    { name: 'Tareas', description: 'CRUD de tareas: cada usuario ve las suyas y el admin ve todas' },
    { name: 'IA', description: 'Desglose de una tarea en subtareas con el asistente de IA' },
    { name: 'Subtareas', description: 'Guardar, marcar y eliminar subtareas' },
    { name: 'Usuarios', description: 'Administración de usuarios (solo admin)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token que entrega POST /auth/login. Expira según JWT_EXPIRES_IN (1 hora por defecto).',
      },
    },
    parameters: {
      Id: {
        name: 'id',
        in: 'path',
        required: true,
        description: 'Id numérico del recurso (entero positivo)',
        schema: { type: 'integer', minimum: 1, example: 1 },
      },
    },
    schemas: {
      Usuario: {
        type: 'object',
        description: 'Usuario registrado. Nunca incluye passwordHash.',
        properties: {
          id: { type: 'integer', example: 2 },
          nombre: { type: 'string', maxLength: 60, example: 'Ana Pérez' },
          email: { type: 'string', format: 'email', maxLength: 120, example: 'ana@ejemplo.cl' },
          rol: { type: 'string', enum: ['admin', 'usuario'], example: 'usuario' },
          createdAt: { type: 'string', format: 'date-time', example: '2026-12-08T14:30:00.000Z' },
          updatedAt: { type: 'string', format: 'date-time', example: '2026-12-08T14:30:00.000Z' },
        },
      },
      Subtarea: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 7 },
          titulo: { type: 'string', maxLength: 120, example: 'Conseguir cajas de cartón' },
          completada: { type: 'boolean', example: false },
          generadaPorIA: { type: 'boolean', example: true },
          tareaId: { type: 'integer', example: 3 },
          createdAt: { type: 'string', format: 'date-time', example: '2026-12-08T15:00:00.000Z' },
          updatedAt: { type: 'string', format: 'date-time', example: '2026-12-08T15:00:00.000Z' },
        },
      },
      Tarea: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 3 },
          titulo: { type: 'string', maxLength: 100, example: 'Organizar la mudanza' },
          descripcion: { type: 'string', maxLength: 500, nullable: true, example: 'Cambio de departamento a fin de mes' },
          estado: { type: 'string', enum: ['pendiente', 'en_progreso', 'completada'], example: 'pendiente' },
          prioridad: { type: 'string', enum: ['baja', 'media', 'alta'], example: 'alta' },
          fechaLimite: { type: 'string', format: 'date', nullable: true, example: '2026-12-31' },
          usuarioId: { type: 'integer', example: 2 },
          createdAt: { type: 'string', format: 'date-time', example: '2026-12-08T14:45:00.000Z' },
          updatedAt: { type: 'string', format: 'date-time', example: '2026-12-08T14:45:00.000Z' },
          propietario: {
            type: 'object',
            description: 'Dueño de la tarea (solo en GET /tareas y GET /tareas/{id})',
            properties: {
              id: { type: 'integer', example: 2 },
              nombre: { type: 'string', example: 'Ana Pérez' },
            },
          },
          subtareas: {
            type: 'array',
            description: 'Subtareas (solo en GET /tareas y GET /tareas/{id})',
            items: { $ref: '#/components/schemas/Subtarea' },
          },
        },
      },
      TareaEntrada: {
        type: 'object',
        description: 'Datos de una tarea. En PUT todos los campos son opcionales: solo cambia lo que se envía.',
        properties: {
          titulo: { type: 'string', minLength: 1, maxLength: 100, example: 'Organizar la mudanza' },
          descripcion: { type: 'string', maxLength: 500, example: 'Cambio de departamento a fin de mes' },
          estado: { type: 'string', enum: ['pendiente', 'en_progreso', 'completada'], example: 'pendiente' },
          prioridad: { type: 'string', enum: ['baja', 'media', 'alta'], example: 'alta' },
          fechaLimite: { type: 'string', format: 'date', description: 'Formato AAAA-MM-DD', example: '2026-12-31' },
        },
      },
      Error: {
        type: 'object',
        description: 'Formato de error de toda la API',
        required: ['error'],
        properties: {
          error: { type: 'string', example: 'No tienes permisos para realizar esta acción' },
        },
      },
      ErrorValidacion: {
        type: 'object',
        description: 'Error 400: indica cada campo rechazado y por qué',
        required: ['error', 'detalles'],
        properties: {
          error: { type: 'string', example: 'Datos inválidos' },
          detalles: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                campo: { type: 'string', example: 'titulo' },
                mensaje: { type: 'string', example: 'El título es obligatorio' },
              },
            },
          },
        },
      },
    },
    responses: {
      DatosInvalidos: {
        description: 'Datos inválidos (400)',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ErrorValidacion' },
            example: { error: 'Datos inválidos', detalles: [{ campo: 'titulo', mensaje: 'El título es obligatorio' }] },
          },
        },
      },
      NoAutenticado: {
        description: 'Sin token, o token inválido o expirado (401)',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' },
            examples: {
              sinToken: { summary: 'Sin token', value: { error: 'Token no proporcionado' } },
              tokenInvalido: { summary: 'Token inválido o expirado', value: { error: 'Token inválido o expirado' } },
            },
          },
        },
      },
      SinPermiso: respuestaError(
        'El rol o el dueño del recurso no permiten la acción (403)',
        'No tienes permisos para realizar esta acción'
      ),
      TareaNoEncontrada: respuestaError('La tarea no existe (404)', 'Tarea no encontrada'),
      SubtareaNoEncontrada: respuestaError('La subtarea no existe (404)', 'Subtarea no encontrada'),
      DemasiadasSolicitudes: respuestaError(
        'Se superó el límite de solicitudes (429)',
        'Demasiadas solicitudes. Intenta de nuevo en 15 minutos.'
      ),
      ErrorInterno: respuestaError(
        'Error interno (500), sin detalles técnicos',
        'Ocurrió un error interno en el servidor. Por favor, intente más tarde.'
      ),
    },
  },
};

// swagger-jsdoc busca los archivos con glob, que en Windows necesita "/" en vez de "\"
const rutasDocumentadas = path.join(__dirname, '..', 'routes', '*.js').split(path.sep).join('/');

const especificacion = swaggerJsdoc({ definition: definicion, apis: [rutasDocumentadas] });

module.exports = especificacion;
