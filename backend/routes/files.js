const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const fileController = require('../controllers/fileController');

router.post('/upload', auth, fileController.uploadFile);
router.get('/', auth, fileController.getFiles);
router.put('/:id', auth, fileController.replaceFile);
router.delete('/:id', auth, fileController.deleteFile);
// SSE progress endpoint for a file (client should include token as ?token=JWT)
router.get('/:id/progress', fileController.progressSSE);
router.get('/:id/download', auth, fileController.downloadFile);

// mount transaction route at /api/transactions via main app require

module.exports = router;
