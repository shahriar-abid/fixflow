const cloudinary = require('../config/cloudinary');
const AppError = require('./AppError');

// file is one multer file (memory storage). Returns { url, publicId }.
async function uploadToCloudinary(file, folder) {
  // without the keys Cloudinary's own error is confusing
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY) {
    throw new AppError(503, 'Photo upload is not set up: add the CLOUDINARY_* keys to server/.env');
  }

  // Cloudinary accepts the file as a base64 data URI
  const base64 = file.buffer.toString('base64');
  const result = await cloudinary.uploader.upload(`data:${file.mimetype};base64,${base64}`, { folder });
  return { url: result.secure_url, publicId: result.public_id };
}

function deleteFromCloudinary(publicId) {
  return cloudinary.uploader.destroy(publicId);
}

module.exports = { uploadToCloudinary, deleteFromCloudinary };
