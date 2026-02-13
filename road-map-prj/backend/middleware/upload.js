const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    // Accept images, docs, pdf, markdown, etc.
    const allowedMimeTypes = [
        'application/pdf',
        'application/msword', // .doc
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
        'text/plain',
        'text/markdown', // .md
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'application/zip',
        'application/x-zip-compressed'
    ];

    if (file.mimetype.startsWith('image/') ||
        file.mimetype.startsWith('video/') ||
        allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        // Fallback: check extension if mimetype is generic application/octet-stream
        const ext = path.extname(file.originalname).toLowerCase();
        const allowedExtensions = ['.md', '.txt', '.pdf', '.doc', '.docx', '.zip'];
        if (allowedExtensions.includes(ext)) {
            return cb(null, true);
        }

        console.log('Blocked file type:', file.mimetype, file.originalname);
        cb(new Error('Unsupported file format'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: fileFilter
});

module.exports = upload;
