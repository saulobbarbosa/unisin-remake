const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { Usuario, Administrador, Aluno, ModuloEnsino, AlunoModuloEnsino } = require('../src/models');
const ConquistaService = require('../src/services/ConquistaService');
const { prepararBanco, fecharBanco } = require('./helpers/banco');

beforeAll(prepararBanco);
afterAll(fecharBanco);

let tokenAdmin;
let tokenAluno;
let idAluno;
let idConquista;

async function login(email, senha) {
  const resposta = await request(app).post('/api/auth/login').send({ email, senha });
  return resposta.body.token;
}

beforeAll(async () => {
  const admin = await Usuario.create({
    nome: 'Admin Conquistas',
    dt_nasc: '1990-01-01',
    email: 'admin-conquistas@teste.com',
    senha: await bcrypt.hash('senha123', 4)
  });
  await Administrador.create({ id_usuario: admin.id_usuario });
  tokenAdmin = await login('admin-conquistas@teste.com', 'senha123');

  await request(app).post('/api/alunos').send({
    nome: 'Aluno Conquistas',
    dt_nasc: '2008-01-01',
    email: 'aluno-conquistas@teste.com',
    senha: 'senha123'
  });
  tokenAluno = await login('aluno-conquistas@teste.com', 'senha123');
  const aluno = await Usuario.findOne({ where: { email: 'aluno-conquistas@teste.com' } });
  idAluno = aluno.id_usuario;
});

test('somente administrador cadastra conquistas', async () => {
  const negado = await request(app)
    .post('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({
      nome_conquista: 'Ilegal',
      tipo_requisito: 'vitorias_pvp',
      valor_requisito: 1
    });
  expect(negado.status).toBe(403);

  const conquista = await request(app)
    .post('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAdmin}`)
    .send({
      nome_conquista: 'Cinco vitórias',
      descricao: 'Vença cinco partidas PvP',
      tipo_requisito: 'vitorias_pvp',
      valor_requisito: 5
    });

  expect(conquista.status).toBe(201);
  idConquista = conquista.body.id_conquista;
});

test('rejeita tipo de requisito inválido', async () => {
  const resposta = await request(app)
    .post('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAdmin}`)
    .send({
      nome_conquista: 'Inválida',
      tipo_requisito: 'moedas',
      valor_requisito: 1
    });
  expect(resposta.status).toBe(400);
});

test('verificação desbloqueia uma única vez e rota mostra o progresso', async () => {
  await Aluno.update({ vitorias_pvp: 5 }, { where: { id_usuario: idAluno } });

  const primeira = await ConquistaService.verificarConquistas(idAluno);
  expect(primeira.map((item) => item.nome_conquista)).toEqual(
    expect.arrayContaining(['Primeira vitória', 'Cinco vitórias'])
  );

  const segunda = await ConquistaService.verificarConquistas(idAluno);
  expect(segunda).toHaveLength(0);

  const lista = await request(app)
    .get('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAluno}`);
  const cincoVitorias = lista.body.find((item) => item.id_conquista === idConquista);
  expect(cincoVitorias).toMatchObject({
    id_conquista: idConquista,
    valor_atual: 5,
    valor_requisito: 5,
    conquistado: true,
    ativa: true
  });
});

test('lista conquistas ativas e oculta inativas', async () => {
  const ativas = await request(app)
    .get('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAluno}`);
  expect(ativas.body.some((item) => item.id_conquista === idConquista)).toBe(true);

  await request(app)
    .patch(`/api/conquistas/${idConquista}/status`)
    .set('Authorization', `Bearer ${tokenAdmin}`)
    .send({ ativa: false });

  const depois = await request(app)
    .get('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAluno}`);
  expect(depois.body.some((item) => item.id_conquista === idConquista)).toBe(false);
});

test('requisito de nível usa a média dos módulos do aluno', async () => {
  const conquista = await request(app)
    .post('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAdmin}`)
    .send({
      nome_conquista: 'Nível intermediário',
      tipo_requisito: 'nivel_ensino',
      valor_requisito: 2
    });
  expect(conquista.status).toBe(201);

  const modulo = await ModuloEnsino.create({ nome: 'Módulo Nível Conquista' });
  await AlunoModuloEnsino.bulkCreate([
    {
      id_modulo_ensino: modulo.id_modulo_ensino,
      id_nivel_ensino: 1,
      aluno_id_usuario: idAluno
    },
    {
      id_modulo_ensino: modulo.id_modulo_ensino,
      id_nivel_ensino: 3,
      aluno_id_usuario: idAluno
    }
  ]);

  const desbloqueadas = await ConquistaService.verificarConquistas(idAluno);
  expect(desbloqueadas.map((item) => item.nome_conquista)).toContain('Nível intermediário');
});

test('administrador edita conquista', async () => {
  const resposta = await request(app)
    .put(`/api/conquistas/${idConquista}`)
    .set('Authorization', `Bearer ${tokenAdmin}`)
    .send({ nome_conquista: 'Cinco vitórias PvP', valor_requisito: 5 });

  expect(resposta.status).toBe(200);
  expect(resposta.body.nome_conquista).toBe('Cinco vitórias PvP');
});

test('lista mostra progresso de conquista ainda não atingida', async () => {
  const conquista = await request(app)
    .post('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAdmin}`)
    .send({
      nome_conquista: 'Dez vitórias',
      tipo_requisito: 'vitorias_pvp',
      valor_requisito: 10
    });
  expect(conquista.status).toBe(201);

  const lista = await request(app)
    .get('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAluno}`);

  const pendente = lista.body.find(
    (item) => item.id_conquista === conquista.body.id_conquista
  );
  expect(lista.body[0].id_conquista).toBe(conquista.body.id_conquista);
  expect(pendente).toEqual({
    id_conquista: conquista.body.id_conquista,
    nome_conquista: 'Dez vitórias',
    descricao: null,
    imagem: null,
    tipo_requisito: 'vitorias_pvp',
    valor_atual: 5,
    valor_requisito: 10,
    conquistado: false,
    ativa: true
  });
});

test('seed contém conquistas iniciais com estado de conclusão', async () => {
  const lista = await request(app)
    .get('/api/conquistas')
    .set('Authorization', `Bearer ${tokenAluno}`);

  const nomes = lista.body.map((item) => item.nome_conquista);
  expect(nomes).toEqual(
    expect.arrayContaining([
      'Primeiros passos',
      'Estudioso',
      'Maratonista',
      'Primeira vitória',
      'Guerreiro',
      'Comprador iniciante',
      'Colecionador',
      'Nível Fundamental II',
      'Nível Ensino Médio'
    ])
  );

  expect(lista.body.find((item) => item.nome_conquista === 'Primeira vitória').conquistado).toBe(
    true
  );
  expect(lista.body.find((item) => item.nome_conquista === 'Guerreiro').conquistado).toBe(
    false
  );
});
