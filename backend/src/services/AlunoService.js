const {
  Usuario,
  Aluno,
  Escola,
  AlunoItemLoja,
  ItemLoja,
  ModuloEnsino,
  AlunoModuloEnsino,
  Atividade,
  AlunoAtividade
} = require('../models');
const NivelService = require('./NivelService');
const { categoriaCanonica, aparencia } = require('./LojaService');
const { criarErro } = require('../utils/erro');

function formatar(aluno, nivel) {
  return {
    id_usuario: aluno.id_usuario,
    nome: aluno.usuario.nome,
    email: aluno.usuario.email,
    moedas: aluno.moedas,
    vitorias_pvp: aluno.vitorias_pvp,
    nivel
  };
}

const incluir = [
  {
    model: Usuario,
    as: 'usuario',
    attributes: ['id_usuario', 'nome', 'email', 'dt_nasc']
  }
];

async function listar() {
  const alunos = await Aluno.findAll({ include: incluir, order: [['id_usuario', 'ASC']] });
  const niveis = await NivelService.niveisMedios(alunos.map((aluno) => aluno.id_usuario));
  return alunos.map((aluno) => formatar(aluno, niveis.get(aluno.id_usuario) || 0));
}

async function progressoMaterias(id_usuario) {
  const [modulos, matriculas, conclusoes] = await Promise.all([
    ModuloEnsino.findAll({ order: [['id_modulo_ensino', 'ASC']] }),
    AlunoModuloEnsino.findAll({ where: { aluno_id_usuario: id_usuario } }),
    AlunoAtividade.findAll({ where: { id_usuario }, attributes: ['id_atividade'] })
  ]);

  const nivelPorModulo = new Map(
    matriculas.map((matriculas) => [matriculas.id_modulo_ensino, matriculas.id_nivel_ensino])
  );
  const concluidasIds = new Set(conclusoes.map((conclusao) => conclusao.id_atividade));

  const progresso = [];
  for (const modulo of modulos) {
    const idNivel = nivelPorModulo.get(modulo.id_modulo_ensino) ?? null;
    let total = 0;
    let concluidas = 0;
    if (idNivel) {
      const atividades = await Atividade.findAll({
        where: { ativo: true, id_modulo_ensino: modulo.id_modulo_ensino, id_nivel_ensino: idNivel },
        attributes: ['id_atividade']
      });
      total = atividades.length;
      concluidas = atividades.filter((atividade) => concluidasIds.has(atividade.id_atividade)).length;
    }
    progresso.push({
      id_modulo_ensino: modulo.id_modulo_ensino,
      nome: modulo.nome,
      icone: modulo.icone,
      background: modulo.background,
      gradient: modulo.gradient,
      id_nivel_ensino: idNivel,
      concluidas,
      total,
      pct: total > 0 ? Math.round((concluidas / total) * 100) : 0
    });
  }
  return progresso;
}

async function buscarPorId(id_usuario, extras = {}) {
  const aluno = await Aluno.findByPk(id_usuario, { include: incluir });
  if (!aluno) throw criarErro('Aluno não encontrado', 404);

  const dados = formatar(aluno, await NivelService.nivelMedio(id_usuario));
  if (extras.dt_nasc) dados.dt_nasc = aluno.usuario.dt_nasc;
  if (extras.progresso) dados.progresso = await progressoMaterias(id_usuario);
  if (!extras.aparencia) return dados;

  const equipada = await aparencia(id_usuario);
  return {
    ...dados,
    avatar: equipada.avatar ? equipada.avatar.valor : null,
    borda: equipada.borda ? equipada.borda.valor : null,
    titulo: equipada.titulo ? equipada.titulo.valor : null,
    fundo: equipada.fundo ? equipada.fundo.valor : null
  };
}

async function atualizarMe(id_usuario, dados) {
  const aluno = await Aluno.findByPk(id_usuario, { include: incluir });
  if (!aluno) throw criarErro('Aluno não encontrado', 404);

  const alteracoes = {};
  for (const campo of ['nome', 'dt_nasc', 'email']) {
    if (dados[campo] !== undefined) alteracoes[campo] = dados[campo];
  }

  if (alteracoes.email && alteracoes.email !== aluno.usuario.email) {
    const existente = await Usuario.findOne({ where: { email: alteracoes.email } });
    if (existente) throw criarErro('E-mail já cadastrado', 409);
  }

  if (Object.keys(alteracoes).length > 0) {
    await Usuario.update(alteracoes, { where: { id_usuario } });
  }

  return buscarPorId(id_usuario, { dt_nasc: true });
}

async function escolaDoUsuario(id_usuario) {
  const escola = await Escola.findOne({ where: { id_usuario } });
  if (!escola) throw criarErro('Escola não encontrada', 404);
  return escola;
}

function valorEquipado(itens, categoria) {
  const registro = (itens || []).find(
    (equipado) => categoriaCanonica(equipado.item.categoria) === categoria
  );
  return registro ? registro.item.valor : null;
}

const incluirRanking = [
  { model: Usuario, as: 'usuario', attributes: ['id_usuario', 'nome'] },
  {
    model: AlunoItemLoja,
    as: 'itens',
    required: false,
    where: { equipado: true },
    include: [
      {
        model: ItemLoja,
        as: 'item',
        attributes: ['id_item_loja', 'valor', 'categoria']
      }
    ]
  }
];

async function ranking(id_usuario, criterio = 'moedas') {
  // shortcut: carrega todos os alunos para calcular a posição; trocar por window function se a base crescer.
  const alunos = await Aluno.findAll({
    include: incluirRanking,
    order: [['id_usuario', 'ASC']]
  });

  const niveis =
    criterio === 'nivel'
      ? await NivelService.niveisMedios(alunos.map((aluno) => aluno.id_usuario))
      : null;

  const campo = criterio === 'nivel' ? 'nivel' : 'moedas';
  const pontuacao = (aluno) =>
    criterio === 'nivel' ? niveis.get(aluno.id_usuario) || 0 : aluno.moedas;

  const classificacao = alunos
    .map((aluno) => ({
      id_usuario: aluno.id_usuario,
      nome: aluno.usuario.nome,
      avatar: valorEquipado(aluno.itens, 'avatar'),
      borda: valorEquipado(aluno.itens, 'borda'),
      pontuacao: pontuacao(aluno)
    }))
    .sort((a, b) => b.pontuacao - a.pontuacao || a.id_usuario - b.id_usuario)
    .map((aluno, indice) => ({
      id_usuario: aluno.id_usuario,
      posicao: indice + 1,
      nome: aluno.nome,
      avatar: aluno.avatar,
      borda: aluno.borda,
      [campo]: aluno.pontuacao
    }));

  const meu = classificacao.find((aluno) => aluno.id_usuario === id_usuario);
  if (!meu) throw criarErro('Aluno não encontrado', 404);

  const resposta = classificacao.slice(0, 5);
  if (!resposta.some((aluno) => aluno.posicao === meu.posicao)) {
    resposta.push(meu);
  }

  return resposta;
}

module.exports = { listar, buscarPorId, atualizarMe, escolaDoUsuario, ranking };
