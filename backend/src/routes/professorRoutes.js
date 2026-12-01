const express = require('express');
const ProfessorController = require('../controllers/ProfessorController');
const authMiddleware = require('../middlewares/authMiddleware');
const permitir = require('../middlewares/permissionMiddleware');

const router = express.Router();

router.get('/', authMiddleware, permitir('professor', 'escola', 'administrador'), ProfessorController.listar);
router.get('/:id', authMiddleware, permitir('professor', 'escola', 'administrador'), ProfessorController.buscar);
router.put(
  '/:id',
  authMiddleware,
  permitir('professor', 'escola', 'administrador'),
  ProfessorController.atualizar
);
router.delete(
  '/:id',
  authMiddleware,
  permitir('professor', 'escola', 'administrador'),
  ProfessorController.remover
);

module.exports = router;
