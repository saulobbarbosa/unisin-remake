const express = require('express');
const AlunoController = require('../controllers/AlunoController');
const authMiddleware = require('../middlewares/authMiddleware');
const permitir = require('../middlewares/permissionMiddleware');

const router = express.Router();

router.get('/', authMiddleware, permitir('aluno'), AlunoController.ranking);
router.get('/moedas', authMiddleware, permitir('aluno'), AlunoController.ranking);
router.get('/nivel', authMiddleware, permitir('aluno'), AlunoController.rankingNivel);

module.exports = router;
