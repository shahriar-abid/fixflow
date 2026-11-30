const cloudinary = require('../config/cloudinary');
const AppError = require('./AppError');

// Uploads one file buffer (from multer memory storage) to Cloudinary.
// Usage:  const photo = await uploadToCloudinary(file.buffer, 'fixflow/requests');
// Returns { url, publicId } - save both in the database.
function uploadToCloudinary(buffer, folder) {
  // Without the keys in .env Cloudinary gives a confusing error, so say it plainly
  if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY) {
    throw new AppError(503, 'Photo upload is not set up: add the CLOUDINARY_* keys to server/.env');
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder }, (err, result) => {
      if (err) return reject(err);
      resolve({ url: result.secure_url, publicId: result.public_id });
    });
    stream.end(buffer);
  });
}

// Usage:  await deleteFromCloudinary(photo.publicId);
function deleteFromCloudinary(publicId) {
  return cloudinary.uploader.destroy(publicId);
}

module.exports = { uploadToCloudinary, deleteFromCloudinary };
