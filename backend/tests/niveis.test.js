const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { Usuario, Administrador } = require('../src/models');
const { prepararBanco, fecharBanco } = require('./helpers/banco');

beforeAll(prepararBanco);
afterAll(fecharBanco);

let tokenAdmin;

async function login(email, senha) {
  const resposta = await request(app).post('/api/auth/login').send({ email, senha });
  return resposta.body.token;
}

beforeAll(async () => {
  const admin = await Usuario.create({
    nome: 'Admin Níveis',
    dt_nasc: '1990-01-01',
    email: 'admin-niveis@teste.com',
    senha: await bcrypt.hash('senha123', 4)
  });
  await Administrador.create({ id_usuario: admin.id_usuario });
  tokenAdmin = await login('admin-niveis@teste.com', 'senha123');
});

test('GET /niveis lista os 3 niveis seed', async () => {
  const r = await request(app).get('/api/niveis').set('Authorization', `Bearer ${tokenAdmin}`);
  expect(r.status).toBe(200);
  expect(r.body.map(n => n.nome)).toEqual(['Fundamental I','Fundamental II','Ensino Médio']);
});

test('GET /niveis sem auth retorna 401', async () => {
  const r = await request(app).get('/api/niveis');
  expect(r.status).toBe(401);
});
