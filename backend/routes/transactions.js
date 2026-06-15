const express = require('express')
const router = express.Router()
const auth = require('../middleware/auth')
const { listByFile } = require('../services/transactionService')

router.get('/file/:fileId', auth, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1
        const limit = parseInt(req.query.limit, 10) || 20
        const { rows, total } = await listByFile(req.params.fileId, page, limit)
        res.json({ rows, total, page, limit })
    } catch (err) { next(err) }
})

const { listByUser } = require('../services/transactionService')

router.get('/', auth, async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1
        const limit = parseInt(req.query.limit, 10) || 20
        const userId = req.user && req.user.id
        const { rows, total } = await listByUser(userId, page, limit)
        res.json({ rows, total, page, limit })
    } catch (err) { next(err) }
})

module.exports = router
