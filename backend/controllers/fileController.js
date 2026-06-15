const multer = require('multer');
const path = require('path');
const fs = require('fs');
const generateFilename = require('../utils/generateFilename');
const { saveFileMeta, listFiles, findByHashAndUser, getById, deleteById, updateFileMeta } = require('../services/fileService');
const crypto = require('crypto');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadsDir);
    },
    filename: function (req, file, cb) {
        const fname = generateFilename(file.originalname);
        cb(null, fname);
    }
});

function fileFilter(req, file, cb) {
    const allowed = ['.xls', '.xlsx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only Excel files are allowed'));
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } }).single('file');

exports.uploadFile = (req, res, next) => {
    upload(req, res, async function (err) {
        if (err) return res.status(400).json({ message: err.message });
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        try {
            // compute file hash for duplicate detection
            const fileBuffer = fs.readFileSync(req.file.path);
            const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

            // check duplicate for this user
            const dup = await findByHashAndUser(hash, req.user.id);
            if (dup) {
                // remove uploaded file from disk
                fs.unlinkSync(req.file.path);
                return res.status(409).json({ message: 'Duplicate file' });
            }

            const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
            const saved = await saveFileMeta({
                userId: req.user.id,
                originalName: req.file.originalname,
                fileName: req.file.filename,
                filePath: req.file.path,
                fileUrl,
                hash
            });
            res.status(201).json(saved);
        } catch (error) {
            next(error);
        }
    });
};

// replace (edit) an existing file
exports.replaceFile = (req, res, next) => {
    upload(req, res, async function (err) {
        if (err) return res.status(400).json({ message: err.message });
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        try {
            const existing = await getById(req.params.id);
            if (!existing) return res.status(404).json({ message: 'File not found' });
            if (existing.userId.toString() !== req.user.id) return res.status(403).json({ message: 'Not allowed' });

            const fileBuffer = fs.readFileSync(req.file.path);
            const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');

            const dup = await findByHashAndUser(hash, req.user.id);
            if (dup && dup._id.toString() !== req.params.id) {
                fs.unlinkSync(req.file.path);
                return res.status(409).json({ message: 'Duplicate file' });
            }

            // delete old disk file
            if (fs.existsSync(existing.filePath)) fs.unlinkSync(existing.filePath);

            const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
            const updated = await updateFileMeta(req.params.id, {
                originalName: req.file.originalname,
                fileName: req.file.filename,
                filePath: req.file.path,
                fileUrl,
                hash,
                uploadedAt: new Date()
            });
            res.json(updated);
        } catch (error) {
            next(error);
        }
    });
};

// delete a file
exports.deleteFile = async (req, res, next) => {
    try {
        const existing = await getById(req.params.id);
        if (!existing) return res.status(404).json({ message: 'File not found' });
        if (existing.userId.toString() !== req.user.id) return res.status(403).json({ message: 'Not allowed' });

        if (fs.existsSync(existing.filePath)) fs.unlinkSync(existing.filePath);
        await deleteById(req.params.id);
        res.json({ message: 'Deleted' });
    } catch (err) { next(err) }
};

exports.getFiles = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        // Ensure users can only list their own files
        const userId = req.user && req.user.id;
        const { files, total } = await listFiles(userId, page, limit);
        res.json({ files, total, page, limit });
    } catch (err) {
        next(err);
    }
};
