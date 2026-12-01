const express = require('express');
const NivelController = require('../controllers/NivelController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

router.get('/', NivelController.listar);

module.exports = router;
