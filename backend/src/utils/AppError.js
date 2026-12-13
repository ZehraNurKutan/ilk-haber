class AppError extends Error {
  constructor(statusCode, message, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode || undefined;
    this.isOperational = true;
  }
}

module.exports = AppError;
