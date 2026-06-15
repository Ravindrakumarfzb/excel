const File = require('../models/File');

async function saveFileMeta({ userId, originalName, fileName, filePath, fileUrl, hash }) {
    const file = new File({ userId, originalName, fileName, filePath, fileUrl, hash });
    await file.save();
    return file;
}

async function findByHashAndUser(hash, userId) {
    return await File.findOne({ hash, userId }).exec();
}

async function getById(id) {
    return await File.findById(id).exec();
}

async function deleteById(id) {
    return await File.findByIdAndDelete(id).exec();
}

async function updateFileMeta(id, updates) {
    return await File.findByIdAndUpdate(id, updates, { new: true }).exec();
}

async function listFiles(userId, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const filter = userId ? { userId } : {};
    const files = await File.find(filter).sort({ uploadedAt: -1 }).skip(skip).limit(limit).exec();
    const total = await File.countDocuments(filter);
    return { files, total };
}

module.exports = { saveFileMeta, findByHashAndUser, getById, deleteById, updateFileMeta, listFiles };
