const Transaction = require('../models/Transaction');

async function saveMany(rows) {
    if (!rows || !rows.length) return [];
    return await Transaction.insertMany(rows);
}

async function deleteByFileId(fileId) {
    return await Transaction.deleteMany({ fileId }).exec();
}

async function listByFile(fileId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const filter = { fileId };
    const rows = await Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean().exec();
    const total = await Transaction.countDocuments(filter);
    return { rows, total };
}

async function listByUser(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const filter = { userId };
    const rows = await Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean().exec();
    const total = await Transaction.countDocuments(filter);
    return { rows, total };
}

module.exports = { saveMany, deleteByFileId, listByFile, listByUser };
