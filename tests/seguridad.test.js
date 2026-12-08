// Pruebas de medidas de seguridad: cabeceras, límite de intentos, errores genéricos y tamaño del body (P17 a P20)
const {
  request,
  app,
  sequelize,
  Tarea,
  PASSWORD_PRUEBA,
  reiniciarBD,
  crearUsuarioConToken,
  conToken,
  silenciarConsola,
} = require('./helpers');

let consola, usuario;

beforeAll(async () => {
  consola = silenciarConsola();
  await reiniciarBD();
  usuario = await crearUsuarioConToken({ email: 'usuario@ejemplo.cl' });
});

afterAll(() => sequelize.close());

describe('Seguridad', () => {
  it('P17 cabeceras de Helmet presentes y sin x-powered-by', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
    expect(res.headers['content-security-policy']).toContain("script-src 'self'");
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('P18 sexto intento de login dentro de la ventana responde 429', async () => {
    // 5 intentos fallidos...
    for (let intento = 1; intento <= 5; intento++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'usuario@ejemplo.cl', password: `Incorrecta${intento}` });
      expect(res.status).toBe(401);
    }

    // ...y el sexto se bloquea aunque la contraseña sea la correcta
    const sexto = await request(app)
      .post('/api/auth/login')
      .send({ email: 'usuario@ejemplo.cl', password: PASSWORD_PRUEBA });
    expect(sexto.status).toBe(429);
    expect(sexto.body).toEqual({ error: 'Demasiados intentos de inicio de sesión. Intenta de nuevo en 15 minutos.' });
  });

  it('P19 un error interno forzado responde 500 genérico sin stack trace', async () => {
    // Se simula que la base de datos falla en la próxima consulta
    jest.spyOn(Tarea, 'findAll').mockRejectedValueOnce(new Error('Fallo simulado de la base de datos'));

    const res = await request(app).get('/api/tareas').set(conToken(usuario.token));

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Ocurrió un error interno en el servidor. Por favor, intente más tarde.' });
    expect(res.text).not.toContain('Fallo simulado');
    expect(res.text).not.toMatch(/\bat\s/); // nada de líneas "at archivo.js:10" del stack
    expect(consola.error).toHaveBeenCalled(); // el detalle queda solo en la consola del servidor
  });

  it('P20 body mayor a 10 kb se rechaza con 413', async () => {
    const res = await request(app)
      .post('/api/tareas')
      .set(conToken(usuario.token))
      .send({ titulo: 'Tarea enorme', descripcion: 'x'.repeat(11 * 1024) });

    expect(res.status).toBe(413);
    expect(res.body).toEqual({ error: 'El cuerpo de la solicitud supera el máximo permitido (10 kb)' });
    expect(await Tarea.count()).toBe(0);

    // Un JSON mal formado tampoco es un error del servidor: responde 400
    const malFormado = await request(app)
      .post('/api/tareas')
      .set(conToken(usuario.token))
      .set('Content-Type', 'application/json')
      .send('{"titulo": "sin cerrar"');
    expect(malFormado.status).toBe(400);
  });
});
