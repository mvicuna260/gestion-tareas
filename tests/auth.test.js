// Pruebas de registro, inicio de sesión y protección de rutas con JWT (P01 a P07)
const jwt = require('jsonwebtoken');
const { request, app, sequelize, Usuario, reiniciarBD, silenciarConsola } = require('./helpers');

const datosValidos = { nombre: 'Ana Pérez', email: 'ana@ejemplo.cl', password: 'Segura123' };
let consola;

beforeAll(async () => {
  consola = silenciarConsola();
  await reiniciarBD();
});

afterAll(() => sequelize.close());

describe('Registro', () => {
  it('P01 registro válido responde 201 con rol usuario y sin passwordHash', async () => {
    const res = await request(app).post('/api/auth/registro').send(datosValidos);

    expect(res.status).toBe(201);
    expect(res.body.mensaje).toBe('Usuario registrado');
    expect(res.body.usuario).toMatchObject({ nombre: 'Ana Pérez', email: 'ana@ejemplo.cl', rol: 'usuario' });
    expect(res.body.usuario).not.toHaveProperty('passwordHash');

    // En la base de datos quedó el hash de bcrypt (costo 10), no la contraseña
    const guardado = await Usuario.scope('conPassword').findOne({ where: { email: 'ana@ejemplo.cl' } });
    expect(guardado.passwordHash).toMatch(/^\$2[aby]\$10\$/);
    expect(guardado.passwordHash).not.toContain(datosValidos.password);
  });

  it('P02 registro que envía rol admin se crea igual con rol usuario', async () => {
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ nombre: 'Intruso', email: 'intruso@ejemplo.cl', password: 'Segura123', rol: 'admin' });

    expect(res.status).toBe(201);
    expect(res.body.usuario.rol).toBe('usuario');
    const guardado = await Usuario.findOne({ where: { email: 'intruso@ejemplo.cl' } });
    expect(guardado.rol).toBe('usuario');
  });

  it('P03 email duplicado responde 409', async () => {
    // Mismo email en mayúsculas: se normaliza a minúsculas y se detecta igual
    const res = await request(app)
      .post('/api/auth/registro')
      .send({ ...datosValidos, email: 'ANA@ejemplo.cl' });

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ error: 'El email ya está registrado' });
  });

  it('P04 email inválido o contraseña débil responden 400 con detalles', async () => {
    const casos = [
      [{ ...datosValidos, email: 'no-es-un-email' }, 'email', 'El email no es válido'],
      [{ ...datosValidos, email: 'b@ejemplo.cl', password: 'Corta1' }, 'password', 'La contraseña debe tener al menos 8 caracteres'],
      [{ ...datosValidos, email: 'c@ejemplo.cl', password: 'sololetras' }, 'password', 'La contraseña debe tener al menos un número'],
      [{ ...datosValidos, email: 'd@ejemplo.cl', password: '12345678' }, 'password', 'La contraseña debe tener al menos una letra'],
    ];

    for (const [cuerpo, campo, mensaje] of casos) {
      const res = await request(app).post('/api/auth/registro').send(cuerpo);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Datos inválidos');
      expect(res.body.detalles).toContainEqual({ campo, mensaje });
    }
    expect(await Usuario.count()).toBe(2); // solo los de P01 y P02
  });
});

describe('Inicio de sesión', () => {
  it('P05 login correcto devuelve un JWT', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: datosValidos.email, password: datosValidos.password });

    expect(res.status).toBe(200);
    expect(res.body.usuario).not.toHaveProperty('passwordHash');

    // El token está firmado con HS256, lleva { id, rol } y expira en 1 hora
    const { header, payload } = jwt.decode(res.body.token, { complete: true });
    expect(header.alg).toBe('HS256');
    expect(payload).toMatchObject({ id: res.body.usuario.id, rol: 'usuario' });
    expect(payload.exp - payload.iat).toBe(3600);
    expect(() => jwt.verify(res.body.token, process.env.JWT_SECRET)).not.toThrow();
  });

  it('P06 contraseña incorrecta y email inexistente responden 401 con el mismo mensaje', async () => {
    const claveIncorrecta = await request(app)
      .post('/api/auth/login')
      .send({ email: datosValidos.email, password: 'Incorrecta999' });
    const emailInexistente = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nadie@ejemplo.cl', password: 'Incorrecta999' });

    expect(claveIncorrecta.status).toBe(401);
    expect(emailInexistente.status).toBe(401);
    expect(claveIncorrecta.body).toEqual({ error: 'Credenciales inválidas' });
    expect(emailInexistente.body).toEqual(claveIncorrecta.body);

    // Los intentos fallidos quedan registrados, pero sin la contraseña
    const registros = consola.warn.mock.calls.flat().join(' ');
    expect(registros).toContain('nadie@ejemplo.cl');
    expect(registros).not.toContain('Incorrecta999');
  });
});

describe('Rutas protegidas', () => {
  it('P07 ruta protegida sin token y con token alterado responde 401', async () => {
    const sinToken = await request(app).get('/api/auth/perfil');
    expect(sinToken.status).toBe(401);
    expect(sinToken.body).toEqual({ error: 'Token no proporcionado' });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: datosValidos.email, password: datosValidos.password });
    const [cabecera, carga, firma] = login.body.token.split('.');

    // Se cambia el rol a "admin" dentro del token sin volver a firmarlo
    const cargaAlterada = { ...JSON.parse(Buffer.from(carga, 'base64url')), rol: 'admin' };
    const tokenAlterado = [cabecera, Buffer.from(JSON.stringify(cargaAlterada)).toString('base64url'), firma].join('.');

    // Token "sin firma" (alg none): se rechaza porque solo se acepta HS256
    const cabeceraNone = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const tokenSinFirma = `${cabeceraNone}.${Buffer.from(JSON.stringify(cargaAlterada)).toString('base64url')}.`;

    for (const token of [tokenAlterado, tokenSinFirma, 'basura']) {
      const res = await request(app).get('/api/auth/perfil').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(401);
      expect(res.body).toEqual({ error: 'Token inválido o expirado' });
    }

    // Con el token original sí entra
    const valido = await request(app).get('/api/auth/perfil').set('Authorization', `Bearer ${login.body.token}`);
    expect(valido.status).toBe(200);
    expect(valido.body.usuario).toMatchObject({ email: datosValidos.email, rol: 'usuario' });
    expect(valido.body.usuario).not.toHaveProperty('passwordHash');
  });
});
