const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const fileController = require('../controllers/fileController');

router.post('/upload', auth, fileController.uploadFile);
router.get('/', auth, fileController.getFiles);
router.put('/:id', auth, fileController.replaceFile);
router.delete('/:id', auth, fileController.deleteFile);

module.exports = router;
