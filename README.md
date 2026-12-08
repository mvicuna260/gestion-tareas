# Gestión de Tareas con IA

Aplicación web para organizar tareas y subtareas, con cuentas de usuario, roles y un asistente de inteligencia artificial que propone cómo dividir una tarea en pasos concretos. Está hecha con Node.js y Express siguiendo el patrón MVC (Modelo, Vista, Controlador).

**Autor:** Martín Vicuña. Examen final de *Framework de Desarrollo e IA*, Universidad Mayor.
Es un proyecto individual que parte de la API de tareas que desarrollé en grupo en la Unidad 3 con José Manuel Bahamondez y Sebastián García. Sobre esa base se agregaron el ORM, la autenticación, los roles, la validación, las medidas de seguridad, la IA, la interfaz web, la documentación y las pruebas.

## Qué hace

- **Cuentas y sesión:** registro, inicio de sesión con JWT y cierre de sesión.
- **Tareas:** crear, listar con filtros por estado y prioridad, editar, cambiar de estado y eliminar. Cada persona ve solo sus tareas.
- **Subtareas:** agregarlas a mano, marcarlas como completadas y eliminarlas.
- **Desglose con IA:** el asistente sugiere de 3 a 6 subtareas y una prioridad. La persona las revisa, las edita, elige cuáles guardar y confirma; nada se guarda sin su confirmación.
- **Administración:** el rol `admin` ve las tareas de todos, lista los usuarios y cambia roles.
- **Documentación interactiva** con Swagger en `/api/docs`.

## Tecnologías

| Capa | Herramientas |
|---|---|
| Servidor | Node.js 20 o superior, Express 5 (CommonJS) |
| Base de datos | SQLite con el ORM Sequelize 6 (sin SQL escrito a mano) |
| Autenticación | `jsonwebtoken` (HS256) y `bcryptjs` (costo 10) |
| Validación | `express-validator` 7 con `matchedData()` |
| Seguridad | `helmet`, `cors`, `express-rate-limit`, `dotenv` |
| IA | API de Google Gemini (capa gratuita) mediante su endpoint compatible con OpenAI, llamada con `fetch` nativo de Node, sin SDK |
| Documentación | `swagger-jsdoc` y `swagger-ui-express` (OpenAPI 3) |
| Pruebas y calidad | `jest`, `supertest`, `eslint` con `eslint-plugin-security` |
| Vista | HTML, CSS y JavaScript sin frameworks, en `public/` |

## Requisitos

- [Node.js](https://nodejs.org/) 20 o superior (probado con Node 24) y npm.
- Opcional: [Visual Studio Code](https://code.visualstudio.com/) con la extensión **REST Client** (autor: Huachao Mao) para usar `pruebas.http`.
- Opcional, solo para la IA: una API key gratuita de Google AI Studio (ver [La API key de la IA](#la-api-key-de-la-ia)). Sin ella todo lo demás funciona, y el botón de IA muestra un aviso de servicio no disponible.

## Instalación

1. Descomprime el proyecto (o clónalo) y abre una terminal en su carpeta.
2. Instala las dependencias:

   ```bash
   npm install
   ```

   `sqlite3` necesita compilar su parte nativa al instalarse. `package.json` ya autoriza ese script en `allowScripts`, como pide npm 11. Si al iniciar aparece un error de `sqlite3`, ejecuta `npm rebuild sqlite3`.

## Configuración del archivo `.env`

Copia `.env.example` con el nombre `.env`:

```bash
# Windows (PowerShell o CMD)
copy .env.example .env
# macOS o Linux
cp .env.example .env
```

Después completa los valores:

| Variable | Para qué sirve | Ejemplo |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `NODE_ENV` | Entorno (`development`, `production` o `test`) | `development` |
| `DB_STORAGE` | Archivo de la base de datos SQLite | `./data/tareas.sqlite` |
| `JWT_SECRET` | Clave para firmar los tokens. Mínimo 32 caracteres | (ver abajo) |
| `JWT_EXPIRES_IN` | Duración del token | `1h` |
| `CORS_ORIGIN` | Único origen externo que puede llamar a la API | `http://localhost:3000` |
| `ADMIN_NOMBRE`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Datos del administrador que crea `npm run seed` | `admin@ejemplo.cl` |
| `AI_BASE_URL` | Endpoint de Gemini compatible con OpenAI | `https://generativelanguage.googleapis.com/v1beta/openai` |
| `AI_API_KEY` | API key de Google AI Studio | (ver abajo) |
| `AI_MODEL` | Modelo de Gemini con capa gratuita | `gemini-3.5-flash-lite` |
| `AI_TIMEOUT_MS` | Tiempo máximo de espera de la IA, en milisegundos | `15000` |
| `RATE_LIMIT_GLOBAL`, `RATE_LIMIT_LOGIN`, `RATE_LIMIT_IA` | Opcionales: límites cada 15 minutos (por defecto 100, 5 y 10) | `100` |

Para generar un `JWT_SECRET` aleatorio:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

El servidor no arranca si `JWT_SECRET` tiene menos de 32 caracteres o sigue con el valor de ejemplo. La contraseña del administrador debe tener al menos 8 caracteres, una letra y un número.

> El archivo `.env` contiene secretos: está en `.gitignore` y nunca se sube al repositorio. El único que se versiona es `.env.example`, sin valores reales.

### La API key de la IA

La IA usa la API de Google Gemini con su **capa gratuita**: no pide tarjeta ni tiene costo, pero tiene un límite de solicitudes por minuto y por día. El límite vigente aparece en Google AI Studio.

1. Entra a Google AI Studio (<https://aistudio.google.com>) con una cuenta de Google y acepta las condiciones.
2. En el menú lateral, abre la sección de claves de API (ícono de llave, abajo a la izquierda) y crea una clave nueva (**Crear clave**, o *Create API key* si AI Studio está en inglés). Ponle un nombre, por ejemplo `gestion-tareas`, y deja el proyecto que ofrece por defecto (*Default Gemini Project*).
3. Copia la key y pégala en `.env`, en `AI_API_KEY=`. Después reinicia el servidor.

En la capa gratuita, Google puede usar lo que se envía para mejorar sus productos. La aplicación solo envía el título y la descripción de la tarea, así que no escribas datos personales en las tareas que vayas a desglosar.

Nunca escribas la key en el código ni en otro archivo del proyecto. Si `AI_API_KEY` queda vacía, el endpoint de IA responde 503 con un mensaje genérico y el resto de la aplicación sigue funcionando.

## Crear el administrador

```bash
npm run seed
```

Crea el usuario administrador con `ADMIN_NOMBRE`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Se puede ejecutar varias veces: si el usuario ya existe no lo duplica, y si existía con rol `usuario` lo cambia a `admin`. El registro público siempre crea cuentas con rol `usuario`, así que esta es la forma de tener el primer administrador.

## Ejecución

```bash
npm start      # modo normal
npm run dev    # se reinicia solo al guardar cambios (node --watch)
```

Si todo está bien, la terminal muestra:

```text
✅ Base de datos lista en ./data/tareas.sqlite
🚀 Servidor corriendo en http://localhost:3000
```

La carpeta `data/`, el archivo de la base de datos y sus tablas se crean solos la primera vez.

- **Interfaz web:** <http://localhost:3000>
- **Documentación Swagger:** <http://localhost:3000/api/docs>. Para probar las rutas protegidas, inicia sesión en `POST /auth/login`, copia el `token` y pégalo en el botón **Authorize**.
- **REST Client:** abre `pruebas.http` y ejecuta los bloques en orden con **Send Request**. El token se guarda solo después del login.

| Script | Qué hace |
|---|---|
| `npm start` | Levanta el servidor |
| `npm run dev` | Levanta el servidor y lo reinicia al guardar cambios |
| `npm run seed` | Crea o promueve el administrador |
| `npm test` | Corre las 26 pruebas automatizadas |
| `npm run test:coverage` | Corre las pruebas y muestra la cobertura |
| `npm run lint` | Revisa el código con ESLint y sus reglas de seguridad |

## Endpoints

Todos usan el prefijo `/api`. Las rutas marcadas con 🔒 exigen el encabezado `Authorization: Bearer <token>`.

| Método | Ruta | Acceso | Respuesta correcta |
|---|---|---|---|
| GET | `/health` | Público | 200 `{ estado: 'ok' }` |
| POST | `/auth/registro` | Público | 201 `{ mensaje: 'Usuario registrado', usuario }` |
| POST | `/auth/login` | Público, limitado | 200 `{ token, usuario }` |
| GET | `/auth/perfil` | 🔒 Autenticado | 200 `{ usuario }` |
| GET | `/tareas?estado=&prioridad=` | 🔒 Usuario: propias; admin: todas | 200 `{ total, tareas }` |
| GET | `/tareas/:id` | 🔒 Propietario o admin | 200 `{ tarea }` con sus subtareas |
| POST | `/tareas` | 🔒 Autenticado | 201 `{ mensaje: 'Tarea creada', tarea }` |
| PUT | `/tareas/:id` | 🔒 Propietario o admin | 200 `{ mensaje: 'Tarea actualizada', tarea }` |
| DELETE | `/tareas/:id` | 🔒 Propietario o admin | 200 `{ mensaje: 'Tarea eliminada' }` |
| POST | `/tareas/:id/ia/desglosar` | 🔒 Propietario o admin, limitado | 200 `{ tareaId, sugerencias, prioridadSugerida, advertencias, requiereConfirmacion: true }` |
| POST | `/tareas/:id/subtareas` | 🔒 Propietario o admin | 201 `{ mensaje: 'Subtareas guardadas', subtareas }` |
| PATCH | `/subtareas/:id` | 🔒 Propietario de la tarea o admin | 200 `{ subtarea }` |
| DELETE | `/subtareas/:id` | 🔒 Propietario de la tarea o admin | 200 `{ mensaje: 'Subtarea eliminada' }` |
| GET | `/usuarios` | 🔒 Solo admin | 200 `{ total, usuarios }` |
| PATCH | `/usuarios/:id/rol` | 🔒 Solo admin | 200 `{ mensaje: 'Rol actualizado', usuario }` |

Los errores tienen el mismo formato en toda la API:

| Código | Cuándo | Cuerpo |
|---|---|---|
| 400 | Datos inválidos | `{ error: 'Datos inválidos', detalles: [{ campo, mensaje }] }` |
| 401 | Sin token, token inválido o vencido, o credenciales incorrectas | `{ error: 'Token no proporcionado' }`, `{ error: 'Token inválido o expirado' }` o `{ error: 'Credenciales inválidas' }` |
| 403 | El rol o el dueño no permiten la acción | `{ error: 'No tienes permisos para realizar esta acción' }` |
| 404 | El recurso o la ruta no existen | `{ error: 'Tarea no encontrada' }`, `{ error: 'Ruta no encontrada' }`... |
| 409 | Email ya registrado | `{ error: 'El email ya está registrado' }` |
| 413 | Cuerpo mayor a 10 kb | `{ error: 'El cuerpo de la solicitud supera el máximo permitido (10 kb)' }` |
| 429 | Demasiadas solicitudes | Mensaje en español según el límite |
| 500 | Error interno | `{ error: 'Ocurrió un error interno en el servidor. Por favor, intente más tarde.' }` |
| 503 | La IA no está disponible | `{ error: 'El asistente de IA no está disponible en este momento. Intenta más tarde.' }` |

## Roles

| Acción | `usuario` | `admin` |
|---|---|---|
| Registrarse e iniciar sesión | Sí | Sí |
| Crear tareas | Sí | Sí |
| Ver, editar y eliminar tareas y subtareas | Solo las propias | Las de todos |
| Desglosar una tarea con IA | Solo las propias | Las de todos |
| Listar usuarios y cambiar roles | No (403) | Sí, pero no puede quitarse su propio rol de admin (400) |

El rol se revisa en dos niveles. El middleware `autorizarRoles('admin')` protege las rutas de administración. Los middlewares `cargarTareaPropia` y `cargarSubtareaPropia` revisan que la tarea pertenezca a quien la pide; si no le pertenece y no es admin, responden 403. Como el token se verifica contra la base de datos en cada solicitud, un cambio de rol se aplica de inmediato.

## Medidas de seguridad

- **Contraseñas:** se guardan con hash bcrypt (costo 10) y ninguna respuesta incluye `passwordHash`. Lo impiden el `defaultScope` y el `toJSON` del modelo `Usuario`.
- **JWT:** firmado con HS256, con expiración (`JWT_EXPIRES_IN`) y verificado solo con ese algoritmo. Lleva `{ id, rol }`, nunca datos sensibles. El servidor no arranca con un `JWT_SECRET` débil.
- **Inicio de sesión:** un email inexistente y una contraseña incorrecta responden igual (401 `Credenciales inválidas`). Si el email no existe, igual se compara contra un hash falso, para que el tiempo de respuesta no revele qué cuentas existen.
- **Asignación masiva:** los controladores usan solo los campos validados (`matchedData()`). El registro siempre crea con rol `usuario`, aunque el cuerpo traiga `rol`. El dueño de una tarea sale del token, nunca del cuerpo.
- **Validación de entradas:** `express-validator` revisa cuerpo, parámetros y query: `trim`, largos máximos, listas blancas (`isIn`) para estado, prioridad y rol, `isInt({ min: 1 })` para los id e `isISO8601` para las fechas. Los mensajes están en español e indican el campo.
- **Inyección SQL:** solo se usan métodos del ORM, que envían consultas parametrizadas. No hay `sequelize.query` con texto concatenado.
- **XSS:** la API siempre responde JSON. La interfaz pinta los datos con `textContent` y `createElement`, nunca con `innerHTML`, y todo su JavaScript está en `app.js`, sin scripts inline.
- **Cabeceras HTTP (Helmet):** Content-Security-Policy con `default-src 'self'` y sin scripts inline, `X-Content-Type-Options`, `X-Frame-Options` y otras; además quita `X-Powered-By`.
- **CORS:** solo acepta el origen configurado en `CORS_ORIGIN`.
- **Tamaño del cuerpo:** máximo 10 kb (413); un JSON mal formado responde 400.
- **Límite de solicitudes (`express-rate-limit`):**
  - 100 cada 15 minutos para toda la API.
  - 5 intentos de login fallidos cada 15 minutos por IP; los exitosos no cuentan.
  - 10 desgloses con IA cada 15 minutos por usuario.
- **Errores:** el error 500 es genérico y no muestra la traza; el detalle queda solo en la consola del servidor.
- **Registro de eventos:** `console.warn` para logins fallidos y accesos denegados, y `console.info` para cada uso de la IA (id de usuario, id de tarea y cantidad de sugerencias). Nunca se registran contraseñas, tokens ni el contenido de las tareas.
- **Secretos:** solo en `.env`, que está fuera del repositorio.
- **Análisis estático:** `npm run lint` aplica las reglas de `eslint-plugin-security`.

## Cómo funciona la IA

El botón **Desglosar con IA** de cada tarea sigue estos pasos:

1. La interfaz llama a `POST /api/tareas/:id/ia/desglosar`. La solicitud pasa por el límite de IA, la validación del id y el control de propiedad: solo el dueño o un admin pueden usarla.
2. El servicio `src/services/ia.service.js` envía **solo el título y la descripción** de la tarea, recortados a 100 y 500 caracteres. Antes de enviarlos les quita las etiquetas `<tarea>` y `</tarea>`.
3. Llama con `fetch` a `POST {AI_BASE_URL}/chat/completions`, el endpoint de Gemini compatible con OpenAI, con:
   - la cabecera `Authorization: Bearer {AI_API_KEY}`;
   - el modelo `AI_MODEL`;
   - un mensaje de sistema fijo, que pide responder solo con JSON `{ "subtareas": [...], "prioridadSugerida": "..." }`;
   - `temperature: 0.3`, para respuestas más predecibles;
   - `reasoning_effort: 'low'` y `max_tokens: 8192`: los modelos Gemini 3 siempre razonan antes de responder, así que se pide poco razonamiento y se deja un límite holgado para que la respuesta no quede cortada.

   La espera tiene un tiempo máximo con `AbortController` (`AI_TIMEOUT_MS`).
4. Revisa `finish_reason`. Si la respuesta quedó cortada (`length`) o la bloquearon los filtros de contenido (`content_filter`), la descarta.
5. La función `validarRespuestaIA` revisa la respuesta antes de mostrarla:
   - acepta solo JSON válido;
   - quita HTML;
   - descarta textos vacíos, de menos de 3 o más de 100 caracteres, y duplicados;
   - entrega como máximo 6 sugerencias;
   - exige al menos 2 válidas;
   - si la prioridad no es `baja`, `media` o `alta`, usa `media` y lo anota en `advertencias`.
6. El endpoint responde las sugerencias con `requiereConfirmacion: true` **sin guardar nada**. En pantalla aparecen como casillas editables con el aviso "Contenido generado por IA: revísalo antes de guardar". Solo las que la persona marca y confirma se guardan con `POST /api/tareas/:id/subtareas`, que vuelve a validarlas igual que cualquier texto escrito a mano. Quedan con `generadaPorIA: true` y la etiqueta "IA".

**Defensa contra inyección de instrucciones:** el texto del usuario va delimitado entre `<tarea>` y `</tarea>`, y el mensaje de sistema dice que lo que está dentro es un dato y no una orden. Además, la respuesta se valida en el servidor, se muestra como texto y una persona la confirma antes de guardarla.

**Si algo falla** (sin API key, error de red, tiempo agotado, límite de la capa gratuita superado, respuesta no OK del proveedor o JSON inválido), el servicio lanza `ErrorIA` y el endpoint responde 503 con un mensaje genérico. El detalle queda solo en la consola del servidor.

## Pruebas

```bash
npm test                # 26 pruebas (Jest + Supertest)
npm run test:coverage   # las mismas pruebas y la cobertura de src/
npm run lint            # ESLint con reglas de seguridad
```

Las pruebas usan la app exportada por `src/app.js`, sin levantar el servidor. Trabajan sobre una base de datos en memoria, que se recrea con `sequelize.sync({ force: true })`. **Nunca llaman a la API real de IA**: la simulan con `jest.mock` y con un `fetch` falso.

| Archivo | Pruebas | Qué revisan |
|---|---|---|
| `tests/auth.test.js` | P01 a P07 | Registro, rol forzado a `usuario`, email duplicado, contraseña débil, login, credenciales incorrectas y tokens inválidos |
| `tests/tareas.test.js` | P08 a P13 | CRUD de tareas, filtros, validaciones, inyección SQL y XSS guardados como texto |
| `tests/autorizacion.test.js` | P14 a P16 | Tareas ajenas (403), rutas de admin (403) y administración de usuarios y roles |
| `tests/seguridad.test.js` | P17 a P20 | Cabeceras de Helmet, límite de login (429), error 500 genérico y cuerpo mayor a 10 kb (413) |
| `tests/ia.test.js` | P21 a P26 | `validarRespuestaIA`, desglose con IA simulada, fallas convertidas en 503 y guardado de subtareas confirmadas |

## Estructura de carpetas

```text
gestion-tareas/
├── public/                  # Vista: index.html, styles.css, app.js
├── src/
│   ├── app.js               # Configura Express, middlewares globales y rutas (exporta app para las pruebas)
│   ├── server.js            # Conecta la BD, sincroniza modelos y levanta el servidor
│   ├── seed.js              # Crea el usuario admin desde variables de entorno
│   ├── config/              # database.js (instancia Sequelize), swagger.js
│   ├── models/              # usuario.model.js, tarea.model.js, subtarea.model.js, index.js (asociaciones)
│   ├── controllers/         # auth, tareas, subtareas, ia, usuarios
│   ├── routes/              # index.js, auth, tareas, subtareas, usuarios
│   ├── middlewares/         # auth, roles, propiedad, validar, rateLimit, error
│   ├── validators/          # auth.validator.js, tarea.validator.js, subtarea.validator.js, usuario.validator.js
│   └── services/            # ia.service.js
├── tests/                   # auth, tareas, autorizacion, seguridad, ia (.test.js) + helpers.js
├── .env.example
├── .gitignore
├── eslint.config.js
├── pruebas.http             # Peticiones de ejemplo para la extensión REST Client
├── package.json
└── README.md
```

Cómo se reparte el trabajo en MVC:

- **Modelos** (`src/models/`): definen las tablas, sus reglas y sus relaciones con Sequelize.
- **Vista** (`public/`): la interfaz que ve la persona.
- **Controladores** (`src/controllers/`): reciben la solicitud ya validada y responden.

Alrededor de ellos:

- **Rutas:** conectan cada URL con su cadena de middlewares.
- **Validadores y middlewares:** revisan los datos y los permisos antes de llegar al controlador.
- **Servicio de IA:** concentra la comunicación con el proveedor externo.
