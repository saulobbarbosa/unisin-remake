const { DataTypes } = require('sequelize');

async function up(queryInterface) {
  await queryInterface.addColumn('atividade', 'id_modulo_ensino', {
    type: DataTypes.INTEGER,
    allowNull: true,
    references: { model: 'modulo_ensino', key: 'id_modulo_ensino' },
    onDelete: 'RESTRICT'
  });

  await queryInterface.removeColumn('atividade', 'nome_atividade');
}

async function down(queryInterface) {
  await queryInterface.addColumn('atividade', 'nome_atividade', {
    type: DataTypes.STRING(120),
    allowNull: true
  });

  await queryInterface.removeColumn('atividade', 'id_modulo_ensino');
}

module.exports = { up, down };
