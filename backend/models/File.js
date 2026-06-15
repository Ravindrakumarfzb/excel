const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    originalName: { type: String, required: true },
    fileName: { type: String, required: true },
    filePath: { type: String, required: true },
    fileUrl: { type: String, required: true },
    hash: { type: String, required: true, index: true },
    uploadedAt: { type: Date, default: Date.now },
    processing: { type: Boolean, default: false },
    processedCount: { type: Number, default: 0 },
    columns: { type: [String], default: [] }
});

module.exports = mongoose.model('File', fileSchema);
