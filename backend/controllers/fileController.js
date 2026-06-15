const multer = require('multer');
const path = require('path');
const fs = require('fs');
const generateFilename = require('../utils/generateFilename');
const { saveFileMeta, listFiles, findByHashAndUser, getById, deleteById, updateFileMeta } = require('../services/fileService');
const { saveMany, deleteByFileId } = require('../services/transactionService');
const ExcelJS = require('exceljs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
    destination: function (req, file, cb) { cb(null, uploadsDir); },
    filename: function (req, file, cb) { cb(null, generateFilename(file.originalname)); }
});

function fileFilter(req, file, cb) {
    const allowed = ['.xls', '.xlsx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only Excel files are allowed'));
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 50 * 1024 * 1024 } }).single('file');

// SSE clients map: fileId -> array of response objects
const progressClients = new Map();

function sendProgress(fileId, event, data) {
    const clients = progressClients.get(String(fileId)) || [];
    const payload = typeof data === 'string' ? data : JSON.stringify(data || {});
    clients.forEach(res => {
        try {
            res.write(`event: ${event}\n`);
            res.write(`data: ${payload}\n\n`);
        } catch (e) { /* ignore */ }
    });
}

// Background parser reused by upload and replace flows
async function parseAndSaveFile(fileMeta, userId, diskPath) {
    const BATCH_SIZE = parseInt(process.env.IMPORT_BATCH_SIZE || '500', 10);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.read(fs.createReadStream(diskPath));
    const worksheet = workbook.worksheets[0];
    if (!worksheet) return;

    const map = {
        transactionid: 'transactionId', plazaid: 'plazaId', laneid: 'laneId', lanedirection: 'laneDirection',
        identificationmechanism: 'identificationMechanism', transactiondatetime: 'transactionDateTime', tagid: 'tagId',
        readdatetime: 'readDateTime', journeytype: 'journeyType', journeyamount: 'journeyAmount', transactionamount: 'transactionAmount',
        enoticeamount2x: 'eNoticeAmount', enoticeamount: 'eNoticeAmount', settlementamount: 'settlementAmount', pricemode: 'priceMode',
        netctxntype: 'netcTxnType', plazavc: 'plazaVC', avc: 'avc', mvc: 'mvc', vehicleregno: 'vehicleRegNo', exceptioncode: 'exceptionCode',
        acquirerid: 'acquirerId', issuerid: 'issuerId', responsecode: 'responseCode', transactionstatus: 'transactionStatus',
        responseamount: 'responseAmount', txnclassification: 'txnClassification', acquirerbanksenttime: 'acquirerBankSentTime'
    };

    const numberFields = new Set(['journeyAmount', 'transactionAmount', 'eNoticeAmount', 'settlementAmount', 'responseAmount']);
    const dateFields = new Set(['transactionDateTime', 'readDateTime', 'acquirerBankSentTime']);

    function normalizeHeader(h) { if (!h) return ''; return String(h).toLowerCase().replace(/[^a-z0-9]/g, ''); }
    function parseValue(key, val) {
        if (val === null || val === undefined || val === '') return null;
        if (numberFields.has(key)) { const n = Number(val); return isNaN(n) ? null : n; }
        if (dateFields.has(key)) { if (val instanceof Date) return val; const d = new Date(val); return isNaN(d.getTime()) ? null : d; }
        return String(val);
    }

    let headers = [];
    let batch = [];
    let processed = 0;
    const totalRows = Math.max(0, worksheet.rowCount - 1);

    for (let r = 1; r <= worksheet.rowCount; r++) {
        const row = worksheet.getRow(r);
        const values = row.values; // 1-based
        if (r === 1) {
            headers = values.slice(1).map(v => v == null ? '' : String(v).trim());
            // persist detected columns and mark processing
            try { await updateFileMeta(fileMeta._id, { processing: true, columns: headers }); } catch (e) { }
            continue;
        }
        const hasValue = values.slice(1).some(v => v !== null && v !== undefined && String(v).trim() !== '');
        if (!hasValue) continue;

        const doc = { fileId: fileMeta._id, userId };
        const objectData = {};
        for (let i = 0; i < headers.length; i++) {
            const rawHeader = headers[i] || `col_${i + 1}`;
            const norm = normalizeHeader(rawHeader);
            const key = map[norm] || rawHeader;
            const rawVal = values[i + 1] != null ? values[i + 1] : null;
            const parsed = parseValue(map[norm] || key, rawVal);
            // serialize dates in ObjectData as ISO strings
            if (parsed instanceof Date) objectData[key] = parsed.toISOString();
            else objectData[key] = parsed;
        }
        // set top-level transactionId for easier lookup
        if (objectData.transactionId) doc.transactionId = objectData.transactionId;
        // attach ObjectData as requested
        doc.ObjectData = objectData;
        batch.push(doc);
        processed++;
        if (batch.length >= BATCH_SIZE) {
            await saveMany(batch);
            batch = [];
            // update processed count on file meta and emit progress
            try { await updateFileMeta(fileMeta._id, { processedCount: processed }); } catch (e) { }
            sendProgress(fileMeta._id, 'progress', { processed, total: totalRows, percent: Math.round((processed / Math.max(1, totalRows)) * 100) });
        }
    }
    if (batch.length) { await saveMany(batch); try { await updateFileMeta(fileMeta._id, { processedCount: processed }); } catch (e) { }; sendProgress(fileMeta._id, 'progress', { processed, total: totalRows, percent: Math.round((processed / Math.max(1, totalRows)) * 100) }); }
    // mark processing complete
    try { await updateFileMeta(fileMeta._id, { processing: false, processedCount: processed }); } catch (e) { }
    sendProgress(fileMeta._id, 'done', { processed, total: totalRows });
}

exports.progressSSE = (req, res, next) => {
    // allow token in query: ?token=JWT
    const token = req.query && req.query.token;
    let userId = null;
    if (token) {
        try { const payload = jwt.verify(token, process.env.JWT_SECRET); userId = payload.id || payload._id || null; } catch (e) { /* ignore */ }
    }

    const fileId = req.params.id;
    // setup SSE headers
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.flushHeaders && res.flushHeaders();

    // register client
    const list = progressClients.get(String(fileId)) || [];
    list.push(res);
    progressClients.set(String(fileId), list);

    // on close remove
    req.on('close', () => {
        const cur = progressClients.get(String(fileId)) || [];
        const filtered = cur.filter(r => r !== res);
        if (filtered.length) progressClients.set(String(fileId), filtered);
        else progressClients.delete(String(fileId));
    });
};

// upload
exports.uploadFile = (req, res, next) => {
    upload(req, res, async function (err) {
        if (err) return res.status(400).json({ message: err.message });
        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
        try {
            const fileBuffer = fs.readFileSync(req.file.path);
            const hash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
            const dup = await findByHashAndUser(hash, req.user.id);
            if (dup) { fs.unlinkSync(req.file.path); return res.status(409).json({ message: 'Duplicate file' }); }

            const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
            const saved = await saveFileMeta({ userId: req.user.id, originalName: req.file.originalname, fileName: req.file.filename, filePath: req.file.path, fileUrl, hash });

            // parse in background
            parseAndSaveFile(saved, req.user.id, req.file.path).catch(err => console.error('background parse error', err));
            res.status(201).json(saved);
        } catch (error) { next(error); }
    });
};

// replace (edit)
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
            if (dup && dup._id.toString() !== req.params.id) { fs.unlinkSync(req.file.path); return res.status(409).json({ message: 'Duplicate file' }); }

            if (fs.existsSync(existing.filePath)) fs.unlinkSync(existing.filePath);
            const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
            const updated = await updateFileMeta(req.params.id, { originalName: req.file.originalname, fileName: req.file.filename, filePath: req.file.path, fileUrl, hash, uploadedAt: new Date() });

            // background re-parse
            (async () => {
                try { await deleteByFileId(updated._id); await parseAndSaveFile(updated, req.user.id, req.file.path); } catch (e) { console.error('background re-parse error', e); }
            })();
            res.json(updated);
        } catch (error) { next(error); }
    });
};

// delete
exports.deleteFile = async (req, res, next) => {
    try {
        const existing = await getById(req.params.id);
        if (!existing) return res.status(404).json({ message: 'File not found' });
        if (existing.userId.toString() !== req.user.id) return res.status(403).json({ message: 'Not allowed' });

        if (fs.existsSync(existing.filePath)) fs.unlinkSync(existing.filePath);
        await deleteById(req.params.id);
        try { await deleteByFileId(req.params.id); } catch (e) { console.error('delete transactions error', e); }
        res.json({ message: 'Deleted' });
    } catch (err) { next(err); }
};

// download file
exports.downloadFile = async (req, res, next) => {
    try {
        const existing = await getById(req.params.id);
        if (!existing) return res.status(404).json({ message: 'File not found' });
        // if auth present, ensure ownership
        if (req.user && existing.userId.toString() !== req.user.id) return res.status(403).json({ message: 'Not allowed' });
        if (!existing.filePath || !fs.existsSync(existing.filePath)) return res.status(404).json({ message: 'File not available on disk' });
        return res.download(existing.filePath, existing.originalName);
    } catch (err) { next(err); }
};

exports.getFiles = async (req, res, next) => {
    try {
        const page = parseInt(req.query.page, 10) || 1; const limit = parseInt(req.query.limit, 10) || 10;
        const userId = req.user && req.user.id;
        const { files, total } = await listFiles(userId, page, limit);
        res.json({ files, total, page, limit });
    } catch (err) { next(err); }
};
