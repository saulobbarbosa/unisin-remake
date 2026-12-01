process.env.AVALIACAO_QUANTIDADE_QUESTOES = '2';

const request = require('supertest');
const app = require('../src/app');
const { Aluno, AlunoAtividade, Resposta } = require('../src/models');
const { prepararBanco, fecharBanco } = require('./helpers/banco');

beforeAll(prepararBanco);
afterAll(fecharBanco);

let tokenAluno;
let idAluno;
let tokenProfessor;
let idModuloAv;

async function criarAtividade(nome, id_modulo_ensino) {
  const payload = {
      pergunta: `Pergunta ${nome}?`,
      id_nivel_ensino: 1,
      tipo: 'multipla_escolha',
      alternativas: [
        { resposta: 'Errada', validade: false },
        { resposta: 'Certa', validade: true }
      ]
    };
  if (id_modulo_ensino !== undefined) payload.id_modulo_ensino = id_modulo_ensino;
  const resposta = await request(app)
    .post('/api/atividades')
    .set('Authorization', `Bearer ${tokenProfessor}`)
    .send(payload);
  return resposta.body.id_atividade;
}

async function respostaCorreta(id_atividade) {
  return Resposta.findOne({ where: { atividade_id_atividade: id_atividade, validade: true } });
}

async function responderTodas(questoes, acertar) {
  const respostas = [];
  for (let indice = 0; indice < questoes.length; indice += 1) {
    const questao = questoes[indice];
    const correta = await respostaCorreta(questao.id_atividade);
    const alternativa =
      acertar || (acertar === undefined && indice === 0)
        ? correta
        : questao.alternativas.find((item) => item.id_resposta !== correta.id_resposta);
    respostas.push({ id_atividade: questao.id_atividade, id_resposta: alternativa.id_resposta });
  }
  return respostas;
}

beforeAll(async () => {
  await request(app).post('/api/escolas').send({
    nome: 'Escola Avaliação',
    dt_nasc: '2000-01-01',
    email: 'escola-avaliacao@teste.com',
    senha: 'senha123'
  });
  const loginEscola = await request(app)
    .post('/api/auth/login')
    .send({ email: 'escola-avaliacao@teste.com', senha: 'senha123' });

  await request(app)
    .post('/api/escolas/professores')
    .set('Authorization', `Bearer ${loginEscola.body.token}`)
    .send({
      nome: 'Professor Avaliação',
      dt_nasc: '1985-01-01',
      email: 'prof-avaliacao@teste.com',
      senha: 'senha123'
    });

  const loginProfessor = await request(app)
    .post('/api/auth/login')
    .send({ email: 'prof-avaliacao@teste.com', senha: 'senha123' });
  tokenProfessor = loginProfessor.body.token;

  await request(app).post('/api/alunos').send({
    nome: 'Aluno Avaliação',
    dt_nasc: '2008-01-01',
    email: 'aluno-avaliacao@teste.com',
    senha: 'senha123'
  });
  const loginAluno = await request(app)
    .post('/api/auth/login')
    .send({ email: 'aluno-avaliacao@teste.com', senha: 'senha123' });
  tokenAluno = loginAluno.body.token;
  idAluno = loginAluno.body.usuario.id_usuario;

  await criarAtividade('A');
  await criarAtividade('B');
  await criarAtividade('C');

  const modulo = await request(app)
    .post('/api/modulos')
    .set('Authorization', `Bearer ${tokenProfessor}`)
    .send({ nome: 'Frações Av' });
  idModuloAv = modulo.body.id_modulo_ensino;
  await criarAtividade('Av1', idModuloAv);
  await criarAtividade('Av2', idModuloAv);
  await criarAtividade('Av3', idModuloAv);
});

test('finalizar sem iniciar retorna erro', async () => {
  const resposta = await request(app)
    .post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({ respostas: [] });

  expect(resposta.status).toBe(400);
});

test('inicia avaliação com questões ativas e sem revelar respostas', async () => {
  const resposta = await request(app)
    .post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({});

  expect(resposta.status).toBe(200);
  expect(resposta.body.questoes).toHaveLength(2);
  expect(resposta.body.questoes[0].alternativas[0].validade).toBeUndefined();
});

test('100% de acertos atualiza o aluno para o nível mais alto', async () => {
  const inicio = await request(app)
    .post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({});
  const respostas = await responderTodas(inicio.body.questoes, true);

  const resposta = await request(app)
    .post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({ respostas });

  expect(resposta.status).toBe(200);
  expect(resposta.body.acertos).toBe(2);
  expect(resposta.body.percentual).toBe(100);
  expect(resposta.body.nivel.nome).toBe('Ensino Médio');

  const aluno = await Aluno.findByPk(idAluno);
  expect(aluno.id_nivel_ensino).toBe(3);

  const conclusoes = await AlunoAtividade.count({ where: { id_usuario: idAluno } });
  expect(conclusoes).toBe(0);
});

test('50% de acertos define o nível intermediário', async () => {
  const inicio = await request(app)
    .post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({});
  const respostas = await responderTodas(inicio.body.questoes);

  const resposta = await request(app)
    .post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({ respostas });

  expect(resposta.body.percentual).toBe(50);
  expect(resposta.body.nivel.nome).toBe('Fundamental II');
});

test('0% de acertos define o nível mais baixo', async () => {
  const inicio = await request(app)
    .post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({});
  const respostas = await responderTodas(inicio.body.questoes, false);

  const resposta = await request(app)
    .post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({ respostas });

  expect(resposta.body.percentual).toBe(0);
  expect(resposta.body.nivel.nome).toBe('Fundamental I');
});

test('iniciar com id_modulo_ensino sorteia só daquele modulo', async () => {
  const inicio = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({ id_modulo_ensino: idModuloAv });
  expect(inicio.status).toBe(200);
  expect(inicio.body.questoes.length).toBeGreaterThan(0);
  expect(inicio.body.questoes.every((q) => q.id_modulo_ensino === idModuloAv)).toBe(true);
  expect(inicio.body.questoes[0].alternativas[0].validade).toBeUndefined();
});
test('iniciar com modulo inexistente retorna 404', async () => {
  const r = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: 999999 });
  expect(r.status).toBe(404);
});
test('finalizar por modulo cria matricula com nivel definido', async () => {
  const inicio = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv });
  const respostas = await responderTodas(inicio.body.questoes, true);
  const r = await request(app).post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv, respostas });
  expect(r.status).toBe(200);
  expect(r.body.nivel.nome).toBe('Ensino Médio');
  expect(r.body.matricula).toEqual(expect.objectContaining({ id_modulo_ensino: idModuloAv, id_nivel_ensino: 3, status: 'em_andamento' }));
  const meus = await request(app).get('/api/modulos/meus').set('Authorization', `Bearer ${tokenAluno}`);
  const m = meus.body.find((x) => x.id_modulo_ensino === idModuloAv);
  expect(m.nivel_ensino.nome).toBe('Ensino Médio');
});
test('finalizar com modulo divergente retorna 400 e nao matricula', async () => {
  await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv });
  const r = await request(app).post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: 999999, respostas: [] });
  expect(r.status).toBe(400);
  const { AlunoModuloEnsino } = require('../src/models');
  const count = await AlunoModuloEnsino.count({ where: { aluno_id_usuario: idAluno, id_modulo_ensino: 999999 } });
  expect(count).toBe(0);
});
test('finalizar com modulo omitido quando prova e por modulo retorna 400', async () => {
  await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv });
  const r = await request(app).post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ respostas: [] });
  expect(r.status).toBe(400);
});
test('re-tentativa sobrescreve matricula (uma por materia)', async () => {
  const ciclo = async (acertar) => {
    const inicio = await request(app).post('/api/avaliacoes/iniciar')
      .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv });
    const respostas = await responderTodas(inicio.body.questoes, acertar);
    return request(app).post('/api/avaliacoes/finalizar')
      .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv, respostas });
  };
  const r1 = await ciclo(true);
  expect(r1.status).toBe(200);
  const r2 = await ciclo(false);
  expect(r2.status).toBe(200);
  expect(r2.body.nivel.nome).toBe('Fundamental I');
  const { AlunoModuloEnsino } = require('../src/models');
  const linhas = await AlunoModuloEnsino.findAll({ where: { aluno_id_usuario: idAluno, id_modulo_ensino: idModuloAv } });
  expect(linhas).toHaveLength(1);
  expect(linhas[0].id_nivel_ensino).toBe(1);
});
test('professor nao pode iniciar avaliacao (403)', async () => {
  const r = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenProfessor}`).send({ id_modulo_ensino: idModuloAv });
  expect(r.status).toBe(403);
});
