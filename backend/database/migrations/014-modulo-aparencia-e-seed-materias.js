const { DataTypes } = require('sequelize');

const MATERIAS = [
  { nome: 'Matemática', icone: 'calculator', background: '#006bed', gradient: 'linear-gradient(135deg, #006bed, #003b8e)' },
  { nome: 'Português', icone: 'book', background: '#16A34A', gradient: 'linear-gradient(135deg, #16A34A, #14532D)' },
  { nome: 'Inglês', icone: 'language', background: '#7C3AED', gradient: 'linear-gradient(135deg, #7C3AED, #4C1D95)' },
  { nome: 'História', icone: 'landmark', background: '#EA580C', gradient: 'linear-gradient(135deg, #EA580C, #9A3412)' },
  { nome: 'Geografia', icone: 'globe', background: '#0891B2', gradient: 'linear-gradient(135deg, #0891B2, #164E63)' },
  { nome: 'Química', icone: 'flask', background: '#059669', gradient: 'linear-gradient(135deg, #059669, #064E3B)' },
  { nome: 'Física', icone: 'compass-drafting', background: '#1E3A8A', gradient: 'linear-gradient(135deg, #1E3A8A, #0F172A)' },
  { nome: 'Artes', icone: 'palette', background: '#DC2626', gradient: 'linear-gradient(135deg, #DC2626, #7F1D1D)' },
  { nome: 'Educação Física', icone: 'volleyball', background: '#0F766E', gradient: 'linear-gradient(135deg, #0F766E, #134E4A)' }
];

async function up(queryInterface) {
  for (const campo of ['icone', 'background', 'gradient']) {
    await queryInterface.addColumn('modulo_ensino', campo, {
      type: DataTypes.STRING(100),
      allowNull: true
    });
  }

  const [existentes] = await queryInterface.sequelize.query('SELECT nome FROM modulo_ensino');
  const nomesExistentes = new Set(existentes.map((linha) => linha.nome));
  const novas = MATERIAS.filter((materia) => !nomesExistentes.has(materia.nome));
  if (novas.length > 0) {
    await queryInterface.bulkInsert('modulo_ensino', novas);
  }
}

async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('modulo_ensino', {
    nome: { [Sequelize.Op.in]: MATERIAS.map((m) => m.nome) }
  });

  for (const campo of ['icone', 'background', 'gradient']) {
    await queryInterface.removeColumn('modulo_ensino', campo);
  }
}

module.exports = { up, down };
