// Frontend de Gestión de Tareas: JavaScript sin frameworks.
// Seguridad: todo dato que viene de la API se pinta con textContent / createElement, nunca con
// innerHTML, así un título como <script>alert(1)</script> se muestra como texto y no se ejecuta.
// Los eventos se conectan con addEventListener (la CSP no permite onclick="" en el HTML).
'use strict';

const CLAVE_TOKEN = 'token';
const ESTADOS = new Map([
  ['pendiente', 'Pendiente'],
  ['en_progreso', 'En progreso'],
  ['completada', 'Completada'],
]);
const PRIORIDADES = new Map([
  ['baja', 'Baja'],
  ['media', 'Media'],
  ['alta', 'Alta'],
]);
const ROLES = ['usuario', 'admin'];

let usuarioActual = null;
let temporizadorMensaje = null;

// ==================== Utilidades ====================

// Atajo para buscar un elemento por id
const $ = (id) => document.getElementById(id);

// Crea un elemento HTML. El texto siempre se asigna con textContent (nunca se interpreta como HTML).
function crear(etiqueta, opciones = {}, hijos = []) {
  const elemento = document.createElement(etiqueta);
  if (opciones.clase) elemento.className = opciones.clase;
  if (opciones.texto !== undefined) elemento.textContent = opciones.texto;
  for (const [nombre, valor] of Object.entries(opciones.atributos || {})) {
    elemento.setAttribute(nombre, valor);
  }
  for (const hijo of hijos) {
    if (hijo) elemento.append(hijo);
  }
  return elemento;
}

// Crea un <select> con las opciones de un Map y deja marcada la seleccionada
function crearSelector(opciones, seleccionada, etiquetaAccesible) {
  const selector = crear('select', { atributos: { 'aria-label': etiquetaAccesible } });
  for (const [valor, texto] of opciones) {
    const opcion = crear('option', { texto, atributos: { value: valor } });
    opcion.selected = valor === seleccionada;
    selector.append(opcion);
  }
  return selector;
}

// "2026-12-20" → "20-12-2026"
function formatearFecha(fecha) {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}-${mes}-${anio}`;
}

const esAdmin = () => usuarioActual && usuarioActual.rol === 'admin';

// Muestra un mensaje arriba de la página (error o éxito) y lo oculta después de unos segundos
function mostrarMensaje(texto, tipo = 'error') {
  const caja = $('mensaje');
  caja.textContent = texto;
  caja.className = `mensaje mensaje-${tipo}`;
  caja.hidden = false;
  clearTimeout(temporizadorMensaje);
  temporizadorMensaje = setTimeout(() => {
    caja.hidden = true;
  }, 7000);
}

// ==================== Comunicación con la API ====================

// Arma un texto legible con el error de la API, incluyendo el código HTTP (400, 401, 403, 429, 503...)
function describirError(estado, datos) {
  let texto = datos.error || 'Ocurrió un error inesperado';
  if (Array.isArray(datos.detalles) && datos.detalles.length > 0) {
    texto += ': ' + datos.detalles.map((detalle) => detalle.mensaje).join(' · ');
  }
  return `${texto} (${estado})`;
}

// Llama a la API con el token guardado y devuelve el JSON de la respuesta.
// Si la API responde con un error, lanza un Error con su mensaje para mostrarlo en pantalla.
async function api(ruta, { metodo = 'GET', cuerpo } = {}) {
  const token = sessionStorage.getItem(CLAVE_TOKEN);
  const cabeceras = {};
  if (token) cabeceras.Authorization = `Bearer ${token}`;
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';

  let respuesta;
  try {
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor.');
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    // Con sesión iniciada, un 401 significa que el token expiró o no es válido: se vuelve al inicio
    if (respuesta.status === 401 && token) cerrarSesion();
    throw new Error(describirError(respuesta.status, datos));
  }
  return datos;
}

// ==================== Sesión ====================

function guardarSesion(token, usuario) {
  sessionStorage.setItem(CLAVE_TOKEN, token); // sessionStorage: se borra al cerrar la pestaña
  usuarioActual = usuario;
  mostrarPanel();
}

function cerrarSesion() {
  sessionStorage.removeItem(CLAVE_TOKEN);
  usuarioActual = null;
  $('sesion').hidden = true;
  $('seccion-tareas').hidden = true;
  $('seccion-admin').hidden = true;
  $('seccion-acceso').hidden = false;
  $('lista-tareas').replaceChildren();
  $('tabla-usuarios').replaceChildren();
  // La próxima persona que entre parte con los filtros y el formulario limpios
  $('filtro-estado').value = '';
  $('filtro-prioridad').value = '';
  $('form-tarea').reset();
}

function mostrarPanel() {
  $('seccion-acceso').hidden = true;
  $('seccion-tareas').hidden = false;
  $('sesion').hidden = false;
  $('usuario-actual').textContent = `${usuarioActual.nombre} (${usuarioActual.rol})`;
  $('titulo-lista').textContent = esAdmin() ? 'Todas las tareas' : 'Mis tareas';
  $('seccion-admin').hidden = !esAdmin();
  cargarTareas();
  if (esAdmin()) cargarUsuarios();
}

// Si había una sesión abierta en esta pestaña, se recupera el usuario con el token guardado
async function restaurarSesion() {
  if (!sessionStorage.getItem(CLAVE_TOKEN)) return;
  try {
    const { usuario } = await api('/auth/perfil');
    usuarioActual = usuario;
    mostrarPanel();
  } catch {
    cerrarSesion();
  }
}

async function iniciarSesion(email, password) {
  const { token, usuario } = await api('/auth/login', { metodo: 'POST', cuerpo: { email, password } });
  guardarSesion(token, usuario);
  return usuario;
}

// ==================== Tareas ====================

async function cargarTareas() {
  const parametros = new URLSearchParams();
  if ($('filtro-estado').value) parametros.set('estado', $('filtro-estado').value);
  if ($('filtro-prioridad').value) parametros.set('prioridad', $('filtro-prioridad').value);
  const consulta = parametros.toString();

  try {
    const { total, tareas } = await api(`/tareas${consulta ? `?${consulta}` : ''}`);
    $('total-tareas').textContent = `(${total})`;
    $('lista-tareas').replaceChildren(...tareas.map(crearTarjetaTarea));
    $('sin-tareas').hidden = total > 0;
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

// Construye la tarjeta de una tarea con sus etiquetas, acciones y subtareas
function crearTarjetaTarea(tarea) {
  const etiquetas = crear('div', { clase: 'etiquetas' }, [
    crear('span', { clase: `etiqueta etiqueta-estado-${tarea.estado}`, texto: ESTADOS.get(tarea.estado) }),
    crear('span', {
      clase: `etiqueta etiqueta-prioridad-${tarea.prioridad}`,
      texto: `Prioridad ${PRIORIDADES.get(tarea.prioridad).toLowerCase()}`,
    }),
    tarea.fechaLimite ? crear('span', { clase: 'etiqueta', texto: `Vence el ${formatearFecha(tarea.fechaLimite)}` }) : null,
    esAdmin() && tarea.propietario && tarea.propietario.id !== usuarioActual.id
      ? crear('span', { clase: 'etiqueta etiqueta-propietario', texto: `De ${tarea.propietario.nombre}` })
      : null,
  ]);

  const informacion = crear('div', {}, [
    crear('h3', { clase: 'tarea-titulo', texto: tarea.titulo }),
    tarea.descripcion ? crear('p', { clase: 'tarea-descripcion', texto: tarea.descripcion }) : null,
    etiquetas,
  ]);

  // Acciones: cambiar estado, desglosar con IA y eliminar
  const selectorEstado = crearSelector(ESTADOS, tarea.estado, `Estado de la tarea ${tarea.titulo}`);
  selectorEstado.addEventListener('change', () => cambiarEstado(tarea.id, selectorEstado.value));

  const panelIA = crear('div', { clase: 'panel-ia', atributos: { hidden: '' } });
  const botonIA = crear('button', { clase: 'boton boton-ia', texto: 'Desglosar con IA', atributos: { type: 'button' } });
  botonIA.addEventListener('click', () => desglosarConIA(tarea, panelIA, botonIA));

  const botonEliminar = crear('button', { clase: 'boton boton-peligro', texto: 'Eliminar', atributos: { type: 'button' } });
  botonEliminar.addEventListener('click', () => eliminarTarea(tarea.id, botonEliminar));

  const acciones = crear('div', { clase: 'tarea-acciones' }, [selectorEstado, botonIA, botonEliminar]);

  // Subtareas y formulario para agregar una a mano
  const listaSubtareas = crear('ul', { clase: 'subtareas' }, tarea.subtareas.map(crearFilaSubtarea));
  const campoNueva = crear('input', {
    atributos: { type: 'text', minlength: '3', maxlength: '120', required: '', placeholder: 'Nueva subtarea', 'aria-label': 'Nueva subtarea' },
  });
  const formSubtarea = crear('form', { clase: 'form-subtarea' }, [
    campoNueva,
    crear('button', { clase: 'boton boton-secundario', texto: 'Agregar', atributos: { type: 'submit' } }),
  ]);
  formSubtarea.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    await guardarSubtareas(tarea.id, [{ titulo: campoNueva.value, generadaPorIA: false }], 'Subtarea agregada.');
  });

  return crear('li', { clase: `tarea estado-${tarea.estado}` }, [
    crear('div', { clase: 'tarea-cabecera' }, [informacion, acciones]),
    listaSubtareas,
    formSubtarea,
    panelIA,
  ]);
}

async function crearTarea(evento) {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const campos = Object.fromEntries(new FormData(formulario));

  // Solo se envían los campos con valor
  const cuerpo = { titulo: campos.titulo, prioridad: campos.prioridad };
  if (campos.descripcion.trim()) cuerpo.descripcion = campos.descripcion;
  if (campos.fechaLimite) cuerpo.fechaLimite = campos.fechaLimite;

  try {
    await api('/tareas', { metodo: 'POST', cuerpo });
    formulario.reset();
    mostrarMensaje('Tarea creada.', 'exito');
    cargarTareas();
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

async function cambiarEstado(id, estado) {
  try {
    await api(`/tareas/${id}`, { metodo: 'PUT', cuerpo: { estado } });
    mostrarMensaje('Estado actualizado.', 'exito');
  } catch (error) {
    mostrarMensaje(error.message);
  }
  cargarTareas();
}

// Eliminar pide un segundo clic para confirmar (sin ventanas emergentes)
async function eliminarTarea(id, boton) {
  if (!boton.classList.contains('confirmando')) {
    boton.classList.add('confirmando');
    boton.textContent = '¿Eliminar? Clic de nuevo';
    setTimeout(() => {
      boton.classList.remove('confirmando');
      boton.textContent = 'Eliminar';
    }, 4000);
    return;
  }
  try {
    await api(`/tareas/${id}`, { metodo: 'DELETE' });
    mostrarMensaje('Tarea eliminada.', 'exito');
    cargarTareas();
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

// ==================== Subtareas ====================

function crearFilaSubtarea(subtarea) {
  const fila = crear('li', { clase: subtarea.completada ? 'subtarea completada' : 'subtarea' });
  const idCasilla = `subtarea-${subtarea.id}`;

  const casilla = crear('input', { atributos: { type: 'checkbox', id: idCasilla } });
  casilla.checked = subtarea.completada;
  casilla.addEventListener('change', async () => {
    try {
      const { subtarea: actualizada } = await api(`/subtareas/${subtarea.id}`, {
        metodo: 'PATCH',
        cuerpo: { completada: casilla.checked },
      });
      fila.classList.toggle('completada', actualizada.completada);
    } catch (error) {
      casilla.checked = !casilla.checked; // se deshace el cambio si la API lo rechazó
      mostrarMensaje(error.message);
    }
  });

  const botonQuitar = crear('button', {
    clase: 'boton-icono',
    texto: '×',
    atributos: { type: 'button', 'aria-label': `Eliminar subtarea ${subtarea.titulo}`, title: 'Eliminar subtarea' },
  });
  botonQuitar.addEventListener('click', async () => {
    try {
      await api(`/subtareas/${subtarea.id}`, { metodo: 'DELETE' });
      fila.remove();
    } catch (error) {
      mostrarMensaje(error.message);
    }
  });

  fila.append(casilla, crear('label', { texto: subtarea.titulo, atributos: { for: idCasilla } }));
  if (subtarea.generadaPorIA) {
    fila.append(crear('span', {
      clase: 'etiqueta etiqueta-ia',
      texto: 'IA',
      atributos: { title: 'Sugerida por la IA y confirmada por una persona' },
    }));
  }
  fila.append(botonQuitar);
  return fila;
}

async function guardarSubtareas(tareaId, subtareas, mensajeExito) {
  try {
    await api(`/tareas/${tareaId}/subtareas`, { metodo: 'POST', cuerpo: { subtareas } });
    mostrarMensaje(mensajeExito, 'exito');
    cargarTareas();
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

// ==================== IA: desglosar tarea ====================

async function desglosarConIA(tarea, panel, boton) {
  boton.disabled = true;
  boton.textContent = 'Consultando a la IA…';
  try {
    const resultado = await api(`/tareas/${tarea.id}/ia/desglosar`, { metodo: 'POST' });
    mostrarSugerencias(tarea, panel, resultado);
  } catch (error) {
    mostrarMensaje(error.message);
  } finally {
    boton.disabled = false;
    boton.textContent = 'Desglosar con IA';
  }
}

// Muestra las sugerencias como casillas editables (todas marcadas). Nada se guarda hasta
// que la persona revisa y presiona "Guardar seleccionadas".
function mostrarSugerencias(tarea, panel, { sugerencias, prioridadSugerida, advertencias }) {
  const filas = sugerencias.map((texto, indice) => {
    const casilla = crear('input', { atributos: { type: 'checkbox', 'aria-label': `Incluir sugerencia ${indice + 1}` } });
    casilla.checked = true;
    const campo = crear('input', {
      clase: 'campo-sugerencia',
      atributos: { type: 'text', maxlength: '120', 'aria-label': `Texto de la sugerencia ${indice + 1}` },
    });
    campo.value = texto; // .value, no innerHTML: el texto de la IA nunca se interpreta como HTML
    return crear('li', { clase: 'sugerencia' }, [casilla, campo]);
  });

  const botonGuardar = crear('button', { clase: 'boton', texto: 'Guardar seleccionadas', atributos: { type: 'button' } });
  botonGuardar.addEventListener('click', () => {
    const elegidas = filas
      .filter((fila) => fila.querySelector('input[type="checkbox"]').checked)
      .map((fila) => ({ titulo: fila.querySelector('.campo-sugerencia').value.trim(), generadaPorIA: true }))
      .filter((subtarea) => subtarea.titulo);
    if (elegidas.length === 0) {
      mostrarMensaje('Marca al menos una sugerencia para guardar.');
      return;
    }
    guardarSubtareas(tarea.id, elegidas, `Se guardaron ${elegidas.length} subtareas.`);
  });

  const botonDescartar = crear('button', { clase: 'boton boton-secundario', texto: 'Descartar', atributos: { type: 'button' } });
  botonDescartar.addEventListener('click', () => {
    panel.hidden = true;
    panel.replaceChildren();
  });

  const elementos = [
    crear('p', { clase: 'aviso-ia', texto: 'Contenido generado por IA: revísalo antes de guardar' }),
    crear('p', { texto: `Prioridad sugerida: ${PRIORIDADES.get(prioridadSugerida)}` }),
    advertencias.length > 0
      ? crear('ul', { clase: 'advertencias' }, advertencias.map((advertencia) => crear('li', { texto: advertencia })))
      : null,
    crear('ul', { clase: 'sugerencias' }, filas),
    crear('div', { clase: 'acciones' }, [botonGuardar, botonDescartar]),
  ];
  panel.replaceChildren(...elementos.filter(Boolean));
  panel.hidden = false;
}

// ==================== Administración ====================

async function cargarUsuarios() {
  try {
    const { usuarios } = await api('/usuarios');
    $('tabla-usuarios').replaceChildren(...usuarios.map(crearFilaUsuario));
  } catch (error) {
    mostrarMensaje(error.message);
  }
}

function crearFilaUsuario(usuario) {
  const opciones = new Map(ROLES.map((rol) => [rol, rol]));
  const selector = crearSelector(opciones, usuario.rol, `Rol de ${usuario.nombre}`);
  if (usuario.id === usuarioActual.id) {
    selector.disabled = true; // la API tampoco permite quitarse el rol admin a uno mismo
    selector.title = 'No puedes cambiar tu propio rol';
  }
  selector.addEventListener('change', async () => {
    try {
      const respuesta = await api(`/usuarios/${usuario.id}/rol`, { metodo: 'PATCH', cuerpo: { rol: selector.value } });
      mostrarMensaje(`${respuesta.mensaje}: ${respuesta.usuario.nombre} ahora es ${respuesta.usuario.rol}.`, 'exito');
    } catch (error) {
      mostrarMensaje(error.message);
      cargarUsuarios();
    }
  });

  return crear('tr', {}, [
    crear('td', { texto: usuario.nombre }),
    crear('td', { texto: usuario.email }),
    crear('td', {}, [selector]),
  ]);
}

// ==================== Eventos de la página ====================

$('form-login').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const { email, password } = Object.fromEntries(new FormData(formulario));
  try {
    const usuario = await iniciarSesion(email, password);
    formulario.reset();
    mostrarMensaje(`Hola, ${usuario.nombre}.`, 'exito');
  } catch (error) {
    mostrarMensaje(error.message);
  }
});

$('form-registro').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const formulario = evento.currentTarget;
  const { nombre, email, password } = Object.fromEntries(new FormData(formulario));
  try {
    await api('/auth/registro', { metodo: 'POST', cuerpo: { nombre, email, password } });
    await iniciarSesion(email, password); // después de registrarse, entra directo
    formulario.reset();
    mostrarMensaje('Cuenta creada. Ya puedes usar la aplicación.', 'exito');
  } catch (error) {
    mostrarMensaje(error.message);
  }
});

$('boton-salir').addEventListener('click', () => {
  cerrarSesion();
  mostrarMensaje('Sesión cerrada.', 'exito');
});

$('form-tarea').addEventListener('submit', crearTarea);
$('filtro-estado').addEventListener('change', cargarTareas);
$('filtro-prioridad').addEventListener('change', cargarTareas);

restaurarSesion();
