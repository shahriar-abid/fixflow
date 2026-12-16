// An error with an HTTP status code.
// Usage in a service:  throw new AppError(404, 'Request not found');
class AppError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional: [{ field, message }]
  }
}

module.exports = AppError;
