const ITENS = [
  { nome: 'Borda Vermelha', categoria: 'borda', preco: 5500, valor: '#FF0000' },
  { nome: 'Borda Verde', categoria: 'borda', preco: 500, valor: '#0DFF00' },
  { nome: 'Borda Azul', categoria: 'borda', preco: 500, valor: '#3A7BFD' },
  { nome: 'Borda Marrom', categoria: 'borda', preco: 500, valor: '#8D6E63' },
  { nome: 'Borda Preta', categoria: 'borda', preco: 500, valor: '#000000' },
  { nome: 'Borda Amarela', categoria: 'borda', preco: 500, valor: '#FFB72D' },
  { nome: 'Fundo Vermelho', categoria: 'fundo', preco: 1000, valor: '#FF0000' },
  { nome: 'Fundo Verde', categoria: 'fundo', preco: 1000, valor: '#3A7BFD' },
  { nome: 'Fundo Azul', categoria: 'fundo', preco: 1000, valor: '#3A7BFD' },
  { nome: 'Fundo Marrom', categoria: 'fundo', preco: 1000, valor: '#3A7BFD' },
  { nome: 'Fundo Preta', categoria: 'fundo', preco: 1000, valor: '#000000' },
  { nome: 'Fundo Amarela', categoria: 'fundo', preco: 1000, valor: '#FFB72D' },
  { nome: 'Avatar Moreno', categoria: 'avatar', preco: 1500, valor: '/imgs/boy_black.webp' },
  { nome: 'Avatar Ruivo', categoria: 'avatar', preco: 1500, valor: '/imgs/boy_red.webp' },
  { nome: 'Avatar Loiro', categoria: 'avatar', preco: 1500, valor: '/imgs/boy_yellow.webp' },
  { nome: 'Avatar Morena', categoria: 'avatar', preco: 1500, valor: '/imgs/girl_black.webp' },
  { nome: 'Avatar Ruiva', categoria: 'avatar', preco: 1500, valor: '/imgs/girl_red.webp' },
  { nome: 'Avatar Loira', categoria: 'avatar', preco: 1500, valor: '/imgs/girl_yellow.webp' },
  { nome: 'Novato', categoria: 'titulo', preco: 500, valor: 'Novato' },
  { nome: 'Guerreiro', categoria: 'titulo', preco: 500, valor: 'Guerreiro' },
  { nome: 'O Sábio', categoria: 'titulo', preco: 500, valor: 'O Sábio' },
  { nome: 'Lenda UNISIN', categoria: 'titulo', preco: 500, valor: 'Lenda UNISIN' },
  { nome: 'Mestre da Matérias', categoria: 'titulo', preco: 500, valor: 'Mestre da Matérias' },
  { nome: 'QI Negativo', categoria: 'titulo', preco: 500, valor: 'QI Negativo' }
];

async function up(queryInterface) {
  await queryInterface.bulkInsert(
    'item_loja',
    ITENS.map((item) => ({ ...item, ativo: true }))
  );
}

async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('item_loja', {
    nome: { [Sequelize.Op.in]: ITENS.map((item) => item.nome) }
  });
}

module.exports = { up, down };
