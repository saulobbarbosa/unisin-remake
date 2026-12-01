const { DataTypes } = require('sequelize');

async function up(queryInterface) {
  await queryInterface.addColumn('usuario', 'telefone', {
    type: DataTypes.STRING(20),
    allowNull: true
  });

  await queryInterface.changeColumn('usuario', 'dt_nasc', {
    type: DataTypes.DATEONLY,
    allowNull: true
  });
}

async function down(queryInterface) {
  await queryInterface.removeColumn('usuario', 'telefone');

  await queryInterface.changeColumn('usuario', 'dt_nasc', {
    type: DataTypes.DATEONLY,
    allowNull: false
  });
}

module.exports = { up, down };
