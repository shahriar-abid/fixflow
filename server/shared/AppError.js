// an error that carries its HTTP status code
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // [{ field, message }], optional
  }
}

module.exports = AppError;
