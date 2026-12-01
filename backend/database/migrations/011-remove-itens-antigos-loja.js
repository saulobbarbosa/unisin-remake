const { Op } = require('sequelize');

const NOMES = [
  'Borda Vermelha',
  'Borda Verde',
  'Borda Azul',
  'Borda Marrom',
  'Borda Preta',
  'Borda Amarela',
  'Fundo Vermelho',
  'Fundo Verde',
  'Fundo Azul',
  'Fundo Marrom',
  'Fundo Preta',
  'Fundo Amarela',
  'Avatar Moreno',
  'Avatar Ruivo',
  'Avatar Loiro',
  'Avatar Morena',
  'Avatar Ruiva',
  'Avatar Loira',
  'Novato',
  'Guerreiro',
  'O Sábio',
  'Lenda UNISIN',
  'Mestre da Matérias',
  'QI Negativo'
];

async function up(queryInterface) {
  const [itens] = await queryInterface.sequelize.query(
    'SELECT id_item_loja FROM item_loja WHERE nome IN (:nomes)',
    { replacements: { nomes: NOMES } }
  );

  if (itens.length > 0) {
    await queryInterface.bulkDelete('aluno_has_item_loja', {
      item_loja_id_item_loja: { [Op.notIn]: itens.map((item) => item.id_item_loja) }
    });
  }

  await queryInterface.bulkDelete('item_loja', { nome: { [Op.notIn]: NOMES } });
}

async function down() {
  // Remoção definitiva: os itens antigos e as compras relacionadas não podem ser restaurados.
}

module.exports = { up, down };
