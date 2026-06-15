const path = require('path');
const crypto = require('crypto');

function generateFilename(original) {
    const ext = path.extname(original);
    const name = crypto.randomBytes(8).toString('hex');
    return `${Date.now()}-${name}${ext}`;
}

module.exports = generateFilename;
