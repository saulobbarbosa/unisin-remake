const request = require('supertest');
const app = require('../src/app');
const {
  Aluno,
  Usuario,
  ItemLoja,
  AlunoItemLoja,
  ModuloEnsino,
  AlunoModuloEnsino
} = require('../src/models');
const { prepararBanco, fecharBanco } = require('./helpers/banco');

beforeAll(prepararBanco);
afterAll(fecharBanco);

const alunos = [];

async function criarAluno(nome, email, moedas, vitorias = 0) {
  await request(app).post('/api/alunos').send({
    nome,
    dt_nasc: '2008-01-01',
    email,
    senha: 'senha123'
  });
  const login = await request(app).post('/api/auth/login').send({ email, senha: 'senha123' });
  const usuario = await Usuario.findOne({ where: { email } });
  await Aluno.update(
    { moedas, vitorias_pvp: vitorias },
    { where: { id_usuario: usuario.id_usuario } }
  );
  const aluno = { nome, token: login.body.token, id_usuario: usuario.id_usuario };
  alunos.push(aluno);
  return aluno;
}

function classificado(aluno, posicao, campo, valor) {
  return {
    id_usuario: aluno.id_usuario,
    posicao,
    nome: aluno.nome,
    avatar: null,
    borda: null,
    [campo]: valor
  };
}

beforeAll(async () => {
  await criarAluno('João', 'joao@ranking.com', 100, 3);
  await criarAluno('Maria', 'maria@ranking.com', 90, 1);
  await criarAluno('Pedro', 'pedro@ranking.com', 80, 0);
  await criarAluno('Ana', 'ana@ranking.com', 70, 0);
  await criarAluno('Lucas', 'lucas@ranking.com', 60, 0);
  await criarAluno('Carla', 'carla@ranking.com', 50, 0);
  await criarAluno('Rafael', 'rafael@ranking.com', 40, 0);

  const avatar = await ItemLoja.create({
    nome: 'Avatar Ranking',
    categoria: 'avatar',
    preco: 0,
    valor: '/itens/ranking-avatar.png'
  });
  const borda = await ItemLoja.create({
    nome: 'Borda Ranking',
    categoria: 'borda',
    preco: 0,
    valor: '#123456'
  });
  await AlunoItemLoja.bulkCreate([
    {
      aluno_id_usuario: alunos[0].id_usuario,
      item_loja_id_item_loja: avatar.id_item_loja,
      equipado: true
    },
    {
      aluno_id_usuario: alunos[0].id_usuario,
      item_loja_id_item_loja: borda.id_item_loja,
      equipado: true
    }
  ]);

  const modulo = await ModuloEnsino.create({ nome: 'Módulo Ranking' });
  await AlunoModuloEnsino.bulkCreate([
    {
      id_modulo_ensino: modulo.id_modulo_ensino,
      id_nivel_ensino: 1,
      aluno_id_usuario: alunos[0].id_usuario
    },
    {
      id_modulo_ensino: modulo.id_modulo_ensino,
      id_nivel_ensino: 3,
      aluno_id_usuario: alunos[1].id_usuario
    },
    {
      id_modulo_ensino: modulo.id_modulo_ensino,
      id_nivel_ensino: 2,
      aluno_id_usuario: alunos[2].id_usuario
    }
  ]);
});

test('ranking exige autenticação', async () => {
  const resposta = await request(app).get('/api/ranking');
  expect(resposta.status).toBe(401);
});

test('retorna top 5 por moedas e o usuário autenticado fora do top 5', async () => {
  const resposta = await request(app)
    .get('/api/ranking')
    .set('Authorization', `Bearer ${alunos[6].token}`);

  expect(resposta.status).toBe(200);
  expect(resposta.body).toEqual([
    {
      ...classificado(alunos[0], 1, 'moedas', 100),
      avatar: '/itens/ranking-avatar.png',
      borda: '#123456'
    },
    classificado(alunos[1], 2, 'moedas', 90),
    classificado(alunos[2], 3, 'moedas', 80),
    classificado(alunos[3], 4, 'moedas', 70),
    classificado(alunos[4], 5, 'moedas', 60),
    classificado(alunos[6], 7, 'moedas', 40)
  ]);
});

test('não duplica o usuário autenticado quando ele está no top 5', async () => {
  const resposta = await request(app)
    .get('/api/ranking')
    .set('Authorization', `Bearer ${alunos[2].token}`);

  expect(resposta.status).toBe(200);
  expect(resposta.body).toHaveLength(5);
  expect(resposta.body[2]).toEqual(classificado(alunos[2], 3, 'moedas', 80));
});

test('inclui usuário na sexta posição sem reiniciar a contagem', async () => {
  const resposta = await request(app)
    .get('/api/ranking')
    .set('Authorization', `Bearer ${alunos[5].token}`);

  expect(resposta.body).toHaveLength(6);
  expect(resposta.body[5]).toEqual(classificado(alunos[5], 6, 'moedas', 50));
});

test('rota de moedas retorna o mesmo ranking da rota principal', async () => {
  const principal = await request(app)
    .get('/api/ranking')
    .set('Authorization', `Bearer ${alunos[6].token}`);
  const moedas = await request(app)
    .get('/api/ranking/moedas')
    .set('Authorization', `Bearer ${alunos[6].token}`);

  expect(moedas.status).toBe(200);
  expect(moedas.body).toEqual(principal.body);
});

test('ranking de nível ordena pela média dos módulos', async () => {
  const resposta = await request(app)
    .get('/api/ranking/nivel')
    .set('Authorization', `Bearer ${alunos[6].token}`);

  expect(resposta.status).toBe(200);
  expect(resposta.body).toEqual([
    classificado(alunos[1], 1, 'nivel', 3),
    classificado(alunos[2], 2, 'nivel', 2),
    {
      ...classificado(alunos[0], 3, 'nivel', 1),
      avatar: '/itens/ranking-avatar.png',
      borda: '#123456'
    },
    classificado(alunos[3], 4, 'nivel', 0),
    classificado(alunos[4], 5, 'nivel', 0),
    classificado(alunos[6], 7, 'nivel', 0)
  ]);
  expect(resposta.body[0]).not.toHaveProperty('moedas');
});
