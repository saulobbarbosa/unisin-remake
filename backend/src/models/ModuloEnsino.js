const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ModuloEnsino = sequelize.define(
  'ModuloEnsino',
  {
    id_modulo_ensino: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    nome: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    icone: { type: DataTypes.STRING(100), allowNull: true },
    background: { type: DataTypes.STRING(100), allowNull: true },
    gradient: { type: DataTypes.STRING(100), allowNull: true }
  },
  { tableName: 'modulo_ensino' }
);

module.exports = ModuloEnsino;
