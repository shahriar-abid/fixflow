// Every error in the app ends up here and is sent in one format:
// { success: false, message, errors? }
module.exports = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors;

  // Mongoose: a field failed the schema rules
  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // Mongoose: an id in the URL is not a valid ObjectId
  if (err.name === 'CastError') {
    status = 400;
    message = `Invalid ${err.path}`;
    errors = undefined;
  }

  // MongoDB: unique index broken (e.g. email already used)
  if (err.code === 11000) {
    status = 409;
    message = `${Object.keys(err.keyValue).join(', ')} already exists`;
    errors = undefined;
  }

  // Multer: file too big, too many files
  if (err.name === 'MulterError') {
    status = 400;
    errors = undefined;
    // Multer's own messages ("Unexpected field") mean nothing to a user
    if (err.code === 'LIMIT_FILE_SIZE') message = 'Each photo must be 5 MB or smaller';
    if (err.code === 'LIMIT_UNEXPECTED_FILE') message = 'You can upload at most 5 photos';
  }

  if (status === 500) {
    console.error(err);
    message = 'Something went wrong';
  }

  res.status(status).json({
    success: false,
    message,
    ...(Array.isArray(errors) && { errors }),
  });
};
