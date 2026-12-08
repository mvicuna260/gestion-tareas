# 🗂️ API de Gestión de Tareas — Unidad 3

> API REST con Node.js, Express y SQLite, asistida por Inteligencia Artificial.

---

## 👥 Integrantes
|-----------------|-----|
| [Martín Vicuña] | 
| [José Manuel Bahamondez] 
| [Sebastián García] | 

---

## 📖 Descripción del Proyecto

Esta es una **API REST** que permite gestionar tareas mediante las operaciones básicas de un CRUD (Crear, Leer, Actualizar y Eliminar). Fue construida con:

- **Node.js** — entorno de ejecución.
- **Express** — framework para las rutas.
- **SQLite** — base de datos local (sin necesidad de instalar servidores externos).
- **DeepSeek (IA)** — herramienta de asistencia durante el desarrollo.



--
## ⚙️ Requisitos Previos

Antes de comenzar, asegúrate de tener instalado:

- ✅ [Node.js](https://nodejs.org/) (versión 18 o superior).
- ✅ [Visual Studio Code](https://code.visualstudio.com/) (recomendado, no obligatorio).

---

## 🚀 Guía de Instalación y Ejecución

Sigue estos pasos **en orden**:

### Paso 1 — Instalar dependencias
Abre una terminal en la carpeta raíz del proyecto y ejecuta:
```bash
npm install

Paso 2 — Configurar las variables de entorno
Copia el archivo .env.example y nómbralo .env (queda en la raíz del proyecto). Contiene:

env
PORT=3000
NODE_ENV=development
DB_STORAGE=./data/tareas.sqlite

PORT: puerto donde correrá el servidor.
DB_STORAGE: ruta del archivo de la base de datos.

Paso 3 — Configurar la base de datos
 No necesitas hacer nada manualmente. Al iniciar la aplicación por primera vez, se crearán automáticamente la carpeta data/, el archivo tareas.sqlite y la tabla tareas. Si ya existen, simplemente se conectará.

Paso 4 — Ejecutar la aplicación
En la terminal, ejecuta:

bash
npm start
Si todo está correcto, verás este mensaje:

text
✅ Base de datos lista en ./data/tareas.sqlite
🚀 Servidor corriendo en http://localhost:3000

🧪 Cómo Probar la Aplicación
El proyecto incluye el archivo pruebas.http con las 5 pruebas requeridas. Para ejecutarlas:

Abre el proyecto en VS Code.

Instala la extensión REST Client (autor: Huachao Mao) desde el panel de extensiones.

Abre el archivo pruebas.http.

Verás 5 bloques de peticiones. Haz clic en "Send Request" encima de cada uno.

La respuesta aparecerá en una pestaña a la derecha (códigos 200, 201, 400, etc.).

