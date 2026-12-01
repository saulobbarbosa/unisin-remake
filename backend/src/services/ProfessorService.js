const bcrypt = require('bcryptjs');
const { Usuario, Professor, Escola, Atividade } = require('../models');
const { criarErro } = require('../utils/erro');

function formatar(professor) {
  return {
    id_usuario: professor.id_usuario,
    nome: professor.usuario.nome,
    email: professor.usuario.email,
    dt_nasc: professor.usuario.dt_nasc,
    telefone: professor.usuario.telefone,
    id_escola: professor.id_escola,
    escola: professor.escola ? { id_escola: professor.escola.id_escola, nome: professor.escola.nome } : null
  };
}

const incluir = [
  { model: Usuario, as: 'usuario' },
  { model: Escola, as: 'escola' }
];

async function listar(solicitante) {
  const where = {};
  if (solicitante && solicitante.tipo === 'escola') {
    const escola = await Escola.findOne({ where: { id_usuario: solicitante.id_usuario } });
    if (!escola) throw criarErro('Escola não encontrada', 404);
    where.id_escola = escola.id_escola;
  } else if (solicitante && solicitante.tipo === 'professor') {
    where.id_usuario = solicitante.id_usuario;
  } else if (!solicitante || solicitante.tipo !== 'administrador') {
    throw criarErro('Acesso negado', 403);
  }
  const professores = await Professor.findAll({
    where,
    include: incluir,
    order: [['id_usuario', 'ASC']]
  });
  return professores.map(formatar);
}

async function buscarPorId(id_usuario, solicitante) {
  const professor = await Professor.findByPk(id_usuario, { include: incluir });
  if (!professor) throw criarErro('Professor não encontrado', 404);

  if (solicitante) {
    if (solicitante.tipo === 'professor' && solicitante.id_usuario !== id_usuario) {
      throw criarErro('Professor só pode consultar o próprio perfil', 403);
    }

    if (solicitante.tipo === 'escola') {
      const escola = await Escola.findOne({ where: { id_usuario: solicitante.id_usuario } });
      if (!escola || escola.id_escola !== professor.id_escola) {
        throw criarErro('Professor não pertence à escola', 403);
      }
    }

    if (!['professor', 'escola', 'administrador'].includes(solicitante.tipo)) {
      throw criarErro('Acesso negado', 403);
    }
  }

  return formatar(professor);
}

async function atualizar(id_usuario, dados, solicitante) {
  const professor = await Professor.findByPk(id_usuario);
  if (!professor) throw criarErro('Professor não encontrado', 404);

  if (solicitante.tipo === 'professor' && solicitante.id_usuario !== id_usuario) {
    throw criarErro('Professor só pode alterar o próprio perfil', 403);
  }

  if (solicitante.tipo === 'escola') {
    const escola = await Escola.findOne({ where: { id_usuario: solicitante.id_usuario } });
    if (!escola || escola.id_escola !== professor.id_escola) {
      throw criarErro('Professor não pertence à escola', 403);
    }
  }

  const alteracoes = {};
  for (const campo of ['nome', 'dt_nasc', 'email', 'telefone']) {
    if (dados[campo] !== undefined) alteracoes[campo] = dados[campo];
  }
  if (dados.senha !== undefined) {
    if (typeof dados.senha !== 'string' || !dados.senha) {
      throw criarErro('Campo inválido: senha', 400);
    }
    alteracoes.senha = await bcrypt.hash(dados.senha, process.env.NODE_ENV === 'test' ? 4 : 10);
  }

  if (dados.telefone !== undefined && dados.telefone !== null && String(dados.telefone).length > 20) {
    throw criarErro('Telefone inválido', 400);
  }

  if (dados.dt_nasc !== undefined && dados.dt_nasc !== null && dados.dt_nasc !== '' && Number.isNaN(Date.parse(dados.dt_nasc))) {
    throw criarErro('Data de nascimento inválida', 400);
  }

  if (alteracoes.email) {
    const existente = await Usuario.findOne({ where: { email: alteracoes.email } });
    if (existente && existente.id_usuario !== id_usuario) {
      throw criarErro('E-mail já cadastrado', 409);
    }
  }

  if (Object.keys(alteracoes).length > 0) {
    await Usuario.update(alteracoes, { where: { id_usuario } });
  }

  return buscarPorId(id_usuario);
}

async function remover(id_usuario, solicitante) {
  const professor = await Professor.findByPk(id_usuario, { include: incluir });
  if (!professor) throw criarErro('Professor não encontrado', 404);

  if (solicitante.tipo === 'professor' && solicitante.id_usuario !== id_usuario) {
    throw criarErro('Professor só pode remover o próprio perfil', 403);
  }

  if (solicitante.tipo === 'escola') {
    const escola = await Escola.findOne({ where: { id_usuario: solicitante.id_usuario } });
    if (!escola || escola.id_escola !== professor.id_escola) {
      throw criarErro('Professor não pertence à escola', 403);
    }
  }

  const atividades = await Atividade.count({ where: { id_professor: id_usuario } });
  if (atividades > 0) throw criarErro('Professor possui atividades', 409);

  const removido = formatar(professor);
  await Usuario.destroy({ where: { id_usuario } });
  return removido;
}

module.exports = { listar, buscarPorId, atualizar, remover };
