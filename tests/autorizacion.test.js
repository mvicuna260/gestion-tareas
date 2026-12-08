// Pruebas de roles y de control de propiedad (P14 a P16)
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

const SIN_PERMISOS = { error: 'No tienes permisos para realizar esta acción' };
let consola, admin, usuarioA, usuarioB, tareaA, subtareaA;

beforeAll(async () => {
  consola = silenciarConsola();
  await reiniciarBD();
  admin = await crearUsuarioConToken({ nombre: 'Admin', email: 'admin@ejemplo.cl', rol: 'admin' });
  usuarioA = await crearUsuarioConToken({ nombre: 'Usuario A', email: 'a@ejemplo.cl' });
  usuarioB = await crearUsuarioConToken({ nombre: 'Usuario B', email: 'b@ejemplo.cl' });

  tareaA = await Tarea.create({ titulo: 'Tarea privada de A', usuarioId: usuarioA.usuario.id });
  subtareaA = await Subtarea.create({ titulo: 'Paso de A', tareaId: tareaA.id });
  await Tarea.create({ titulo: 'Tarea de B', usuarioId: usuarioB.usuario.id });
});

afterAll(() => sequelize.close());

describe('Control de propiedad', () => {
  it('P14 usuario B no puede ver, editar ni eliminar una tarea de A (403)', async () => {
    const tokenB = conToken(usuarioB.token);
    const intentos = [
      request(app).get(`/api/tareas/${tareaA.id}`).set(tokenB),
      request(app).put(`/api/tareas/${tareaA.id}`).set(tokenB).send({ titulo: 'Hackeada' }),
      request(app).delete(`/api/tareas/${tareaA.id}`).set(tokenB),
      request(app).post(`/api/tareas/${tareaA.id}/subtareas`).set(tokenB).send({ subtareas: [{ titulo: 'Intrusa' }] }),
      request(app).patch(`/api/subtareas/${subtareaA.id}`).set(tokenB).send({ completada: true }),
      request(app).delete(`/api/subtareas/${subtareaA.id}`).set(tokenB),
    ];

    for (const res of await Promise.all(intentos)) {
      expect(res.status).toBe(403);
      expect(res.body).toEqual(SIN_PERMISOS);
    }

    // B tampoco la ve en su listado
    const listado = await request(app).get('/api/tareas').set(tokenB);
    expect(listado.body.tareas.map((t) => t.titulo)).toEqual(['Tarea de B']);

    // Nada cambió en la base de datos y los intentos quedaron registrados
    await tareaA.reload();
    await subtareaA.reload();
    expect(tareaA.titulo).toBe('Tarea privada de A');
    expect(subtareaA.completada).toBe(false);
    expect(await Subtarea.count({ where: { tareaId: tareaA.id } })).toBe(1);
    expect(consola.warn).toHaveBeenCalledWith(expect.stringContaining('[acceso] Denegado'));

    // El dueño sí puede verla
    const propia = await request(app).get(`/api/tareas/${tareaA.id}`).set(conToken(usuarioA.token));
    expect(propia.status).toBe(200);
    expect(propia.body.tarea.subtareas).toHaveLength(1);
  });
});

describe('Roles', () => {
  it('P15 usuario normal en GET /api/usuarios recibe 403', async () => {
    const lista = await request(app).get('/api/usuarios').set(conToken(usuarioA.token));
    expect(lista.status).toBe(403);
    expect(lista.body).toEqual(SIN_PERMISOS);

    // Tampoco puede darse el rol admin a sí mismo
    const ascenso = await request(app)
      .patch(`/api/usuarios/${usuarioA.usuario.id}/rol`)
      .set(conToken(usuarioA.token))
      .send({ rol: 'admin' });
    expect(ascenso.status).toBe(403);
  });

  it('P16 admin lista usuarios sin passwordHash, ve las tareas de todos y administra roles', async () => {
    const tokenAdmin = conToken(admin.token);

    const lista = await request(app).get('/api/usuarios').set(tokenAdmin);
    expect(lista.status).toBe(200);
    expect(lista.body.total).toBe(3);
    for (const usuario of lista.body.usuarios) {
      expect(usuario).not.toHaveProperty('passwordHash');
    }

    const tareas = await request(app).get('/api/tareas').set(tokenAdmin);
    expect(tareas.status).toBe(200);
    expect(tareas.body.total).toBe(2);
    expect(tareas.body.tareas.map((t) => t.propietario.nombre).sort()).toEqual(['Usuario A', 'Usuario B']);

    const tareaAjena = await request(app).get(`/api/tareas/${tareaA.id}`).set(tokenAdmin);
    expect(tareaAjena.status).toBe(200);

    // Puede cambiar el rol de otro usuario...
    const ascenso = await request(app)
      .patch(`/api/usuarios/${usuarioB.usuario.id}/rol`)
      .set(tokenAdmin)
      .send({ rol: 'admin' });
    expect(ascenso.status).toBe(200);
    expect(ascenso.body).toMatchObject({ mensaje: 'Rol actualizado', usuario: { id: usuarioB.usuario.id, rol: 'admin' } });
    expect(ascenso.body.usuario).not.toHaveProperty('passwordHash');

    // ...pero no quitarse a sí mismo el rol admin, ni asignar un rol fuera de la lista
    const autodegradacion = await request(app)
      .patch(`/api/usuarios/${admin.usuario.id}/rol`)
      .set(tokenAdmin)
      .send({ rol: 'usuario' });
    expect(autodegradacion.status).toBe(400);

    const rolInventado = await request(app)
      .patch(`/api/usuarios/${usuarioA.usuario.id}/rol`)
      .set(tokenAdmin)
      .send({ rol: 'superadmin' });
    expect(rolInventado.status).toBe(400);
    expect(rolInventado.body.detalles).toContainEqual({ campo: 'rol', mensaje: 'El rol debe ser "admin" o "usuario"' });
  });
});
