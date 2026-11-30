const multer = require('multer');
const AppError = require('../shared/AppError');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB per file

// Files are kept in memory (req.files[i].buffer) and then sent to Cloudinary.
// Nothing is written to the server's disk.
// Usage:  router.post('/', protect, upload.array('photos', 5), ...)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new AppError(400, 'Only JPG, PNG or WEBP images are allowed'));
  },
});

module.exports = upload;
