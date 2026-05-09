const multer = require('multer');
const path = require('path');

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Validate file type by both mimetype and extension.
 * Checking both prevents MIME spoofing.
 */
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ALLOWED_MIME_TYPES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
    return cb(null, true);
  }

  const err = new Error('Only .pdf and .docx files are accepted');
  err.status = 415;
  cb(err, false);
};

const upload = multer({
  storage: multer.memoryStorage(), // no disk writes — buffer lives in memory
  fileFilter,
  limits: { fileSize: MAX_SIZE_BYTES },
});

module.exports = { upload };
