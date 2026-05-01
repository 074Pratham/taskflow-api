const { validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

/**
 * Middleware that checks express-validator results and returns formatted errors
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
      value: err.value,
    }));
    return sendError(res, 400, 'Validation failed', formatted);
  }
  next();
};

module.exports = validate;
