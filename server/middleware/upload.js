const multer = require('multer');
const AppError = require('../shared/AppError');
const { MAX_PHOTO_MB } = require('../shared/constants');

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// files stay in memory (file.buffer) until they go to Cloudinary
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_PHOTO_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new AppError(400, 'Only JPG, PNG or WEBP images are allowed'));
  },
});

module.exports = upload;
