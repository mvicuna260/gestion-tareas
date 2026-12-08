// Pruebas del CRUD de tareas, validación de entradas, inyección SQL y XSS (P08 a P13)
const {
  request,
  app,
  sequelize,
  Tarea,
  Subtarea,
  reiniciarBD,
  crearUsuarioConToken,
  conToken,
  silenciarConsola,
} = require('./helpers');

let usuarioA, usuarioB;

beforeAll(async () => {
  silenciarConsola();
  await reiniciarBD();
  usuarioA = await crearUsuarioConToken({ nombre: 'Usuario A', email: 'a@ejemplo.cl' });
  usuarioB = await crearUsuarioConToken({ nombre: 'Usuario B', email: 'b@ejemplo.cl' });
});

afterAll(() => sequelize.close());

// Atajo: crea una tarea por la API con el token indicado
const crearTarea = (token, datos) => request(app).post('/api/tareas').set(conToken(token)).send(datos);

describe('CRUD de tareas', () => {
  it('P08 crear tarea válida responde 201', async () => {
    const res = await crearTarea(usuarioA.token, {
      titulo: '  Preparar defensa oral  ',
      descripcion: 'Repasar rutas, modelos y seguridad',
      prioridad: 'alta',
      fechaLimite: '2026-12-20',
      usuarioId: usuarioB.usuario.id, // se ignora: el dueño es quien tiene el token
    });

    expect(res.status).toBe(201);
    expect(res.body.mensaje).toBe('Tarea creada');
    expect(res.body.tarea).toMatchObject({
      titulo: 'Preparar defensa oral', // se quitaron los espacios de los extremos
      descripcion: 'Repasar rutas, modelos y seguridad',
      estado: 'pendiente', // valor por defecto
      prioridad: 'alta',
      fechaLimite: '2026-12-20',
      usuarioId: usuarioA.usuario.id,
    });
  });

  it('P09 listar devuelve solo las tareas propias y respeta los filtros', async () => {
    await crearTarea(usuarioA.token, { titulo: 'Comprar materiales', estado: 'completada', prioridad: 'baja' });
    await crearTarea(usuarioA.token, { titulo: 'Escribir informe', estado: 'en_progreso', prioridad: 'alta' });
    await crearTarea(usuarioB.token, { titulo: 'Tarea de B', prioridad: 'alta' });

    const todas = await request(app).get('/api/tareas').set(conToken(usuarioA.token));
    expect(todas.status).toBe(200);
    expect(todas.body.total).toBe(3);
    expect(todas.body.tareas.every((t) => t.usuarioId === usuarioA.usuario.id)).toBe(true);

    const completadas = await request(app).get('/api/tareas?estado=completada').set(conToken(usuarioA.token));
    expect(completadas.body.tareas.map((t) => t.titulo)).toEqual(['Comprar materiales']);

    const altas = await request(app).get('/api/tareas?prioridad=alta').set(conToken(usuarioA.token));
    expect(altas.body.total).toBe(2); // la tarea "alta" de B no aparece

    const combinadas = await request(app)
      .get('/api/tareas?estado=en_progreso&prioridad=alta')
      .set(conToken(usuarioA.token));
    expect(combinadas.body.tareas.map((t) => t.titulo)).toEqual(['Escribir informe']);

    const filtroVacio = await request(app).get('/api/tareas?estado=&prioridad=').set(conToken(usuarioA.token));
    expect(filtroVacio.body.total).toBe(3);
  });

  it('P10 actualizar y eliminar una tarea propia responde 200; luego GET da 404', async () => {
    const creada = await crearTarea(usuarioA.token, { titulo: 'Tarea temporal' });
    const id = creada.body.tarea.id;
    await Subtarea.create({ titulo: 'Paso temporal', tareaId: id });

    const actualizada = await request(app)
      .put(`/api/tareas/${id}`)
      .set(conToken(usuarioA.token))
      .send({ estado: 'completada', descripcion: 'Lista' });
    expect(actualizada.status).toBe(200);
    expect(actualizada.body.mensaje).toBe('Tarea actualizada');
    expect(actualizada.body.tarea).toMatchObject({ titulo: 'Tarea temporal', estado: 'completada', descripcion: 'Lista' });

    const detalle = await request(app).get(`/api/tareas/${id}`).set(conToken(usuarioA.token));
    expect(detalle.status).toBe(200);
    expect(detalle.body.tarea.subtareas).toHaveLength(1);

    const eliminada = await request(app).delete(`/api/tareas/${id}`).set(conToken(usuarioA.token));
    expect(eliminada.status).toBe(200);
    expect(eliminada.body).toEqual({ mensaje: 'Tarea eliminada' });

    const despues = await request(app).get(`/api/tareas/${id}`).set(conToken(usuarioA.token));
    expect(despues.status).toBe(404);
    expect(despues.body).toEqual({ error: 'Tarea no encontrada' });
    expect(await Subtarea.count({ where: { tareaId: id } })).toBe(0); // borrado en cascada
  });
});

describe('Validación de entradas', () => {
  it('P11 título vacío o solo espacios, estado fuera de la lista e id no numérico responden 400', async () => {
    for (const titulo of ['', '   ']) {
      const res = await crearTarea(usuarioA.token, { titulo });
      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: 'Datos inválidos',
        detalles: [{ campo: 'titulo', mensaje: 'El título es obligatorio' }],
      });
    }

    const estadoInvalido = await crearTarea(usuarioA.token, { titulo: 'Válida', estado: 'borrada' });
    expect(estadoInvalido.status).toBe(400);
    expect(estadoInvalido.body.detalles[0].campo).toBe('estado');

    const tituloLargo = await crearTarea(usuarioA.token, { titulo: 'x'.repeat(101) });
    expect(tituloLargo.status).toBe(400);
    expect(tituloLargo.body.detalles[0].mensaje).toBe('El título no puede superar los 100 caracteres');

    const fechaInvalida = await crearTarea(usuarioA.token, { titulo: 'Válida', fechaLimite: '31/12/2026' });
    expect(fechaInvalida.status).toBe(400);
    expect(fechaInvalida.body.detalles[0].campo).toBe('fechaLimite');

    for (const ruta of ['/api/tareas/abc', '/api/tareas/0', '/api/tareas/1.5']) {
      const res = await request(app).get(ruta).set(conToken(usuarioA.token));
      expect(res.status).toBe(400);
      expect(res.body.detalles).toEqual([{ campo: 'id', mensaje: 'El id debe ser un número entero positivo' }]);
    }

    const putIdInvalido = await request(app).put('/api/tareas/abc').set(conToken(usuarioA.token)).send({ titulo: 'x' });
    expect(putIdInvalido.status).toBe(400);
  });

  it('P12 título con SQL se guarda como texto y la tabla sigue funcionando; filtro estado con SQL responde 400', async () => {
    const titulo = "'; DROP TABLE tareas; --";
    const res = await crearTarea(usuarioA.token, { titulo });
    expect(res.status).toBe(201);
    expect(res.body.tarea.titulo).toBe(titulo);

    // La tabla sigue existiendo y el texto quedó guardado tal cual
    const listado = await request(app).get('/api/tareas').set(conToken(usuarioA.token));
    expect(listado.status).toBe(200);
    expect(listado.body.tareas.map((t) => t.titulo)).toContain(titulo);
    expect(await Tarea.count()).toBeGreaterThan(0);

    const filtroConSQL = await request(app)
      .get('/api/tareas')
      .query({ estado: "pendiente' OR '1'='1" })
      .set(conToken(usuarioA.token));
    expect(filtroConSQL.status).toBe(400);
    expect(filtroConSQL.body.detalles[0].campo).toBe('estado');

    const idConSQL = await request(app).get('/api/tareas/1%20OR%201=1').set(conToken(usuarioA.token));
    expect(idConSQL.status).toBe(400);
  });

  it('P13 título con <script> se devuelve como texto dentro de JSON', async () => {
    const titulo = '<script>alert(1)</script>';
    const res = await crearTarea(usuarioA.token, { titulo });

    expect(res.status).toBe(201);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body.tarea.titulo).toBe(titulo); // se guarda y se devuelve como texto, sin interpretarse

    const detalle = await request(app).get(`/api/tareas/${res.body.tarea.id}`).set(conToken(usuarioA.token));
    expect(detalle.headers['content-type']).toMatch(/application\/json/);
    expect(detalle.body.tarea.titulo).toBe(titulo);
  });
});
