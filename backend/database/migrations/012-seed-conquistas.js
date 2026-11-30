const CONQUISTAS = [
  {
    nome_conquista: 'Primeiros passos',
    descricao: 'Conclua sua primeira atividade',
    tipo_requisito: 'atividades_concluidas',
    valor_requisito: 1
  },
  {
    nome_conquista: 'Estudioso',
    descricao: 'Conclua 10 atividades',
    tipo_requisito: 'atividades_concluidas',
    valor_requisito: 10
  },
  {
    nome_conquista: 'Maratonista',
    descricao: 'Conclua 25 atividades',
    tipo_requisito: 'atividades_concluidas',
    valor_requisito: 25
  },
  {
    nome_conquista: 'Primeira vitória',
    descricao: 'Vença sua primeira batalha PvP',
    tipo_requisito: 'vitorias_pvp',
    valor_requisito: 1
  },
  {
    nome_conquista: 'Guerreiro',
    descricao: 'Vença 10 batalhas PvP',
    tipo_requisito: 'vitorias_pvp',
    valor_requisito: 10
  },
  {
    nome_conquista: 'Comprador iniciante',
    descricao: 'Compre seu primeiro item na loja',
    tipo_requisito: 'itens_comprados',
    valor_requisito: 1
  },
  {
    nome_conquista: 'Colecionador',
    descricao: 'Compre 5 itens na loja',
    tipo_requisito: 'itens_comprados',
    valor_requisito: 5
  },
  {
    nome_conquista: 'Nível Fundamental II',
    descricao: 'Alcance o nível médio 2',
    tipo_requisito: 'nivel_ensino',
    valor_requisito: 2
  },
  {
    nome_conquista: 'Nível Ensino Médio',
    descricao: 'Alcance o nível médio 3',
    tipo_requisito: 'nivel_ensino',
    valor_requisito: 3
  }
];

async function up(queryInterface) {
  await queryInterface.bulkInsert(
    'conquista',
    CONQUISTAS.map((conquista) => ({ ...conquista, ativa: true }))
  );
}

async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('conquista', {
    nome_conquista: {
      [Sequelize.Op.in]: CONQUISTAS.map((conquista) => conquista.nome_conquista)
    }
  });
}

module.exports = { up, down };
