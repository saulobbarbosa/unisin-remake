const NivelService = require('../services/NivelService');
const { responderErro } = require('../utils/erro');

async function listar(req, res) {
  try {
    const niveis = await NivelService.listar();
    return res.json(niveis);
  } catch (erro) {
    return responderErro(res, erro);
  }
}

module.exports = { listar };
