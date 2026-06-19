const { BadRequestError } = require("../utils/customError");

function handleValidationError(result) {
  if (
    result.error &&
    result.error.issues &&
    result.error.issues.length > 0
  ) {
    const customErrorMessage = result.error.issues[0].message;
    const fieldName = result.error.issues[0].path.join(".");
    throw new BadRequestError(`${fieldName}: ${customErrorMessage}`);
  }

  throw new BadRequestError("Validation failed.");
}

/**
 * Middleware generator untuk memvalidasi request body menggunakan Zod
 * validateBody (using arrow function)
 */
const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      handleValidationError(result);
    }

    req.body = result.data;
    next();
  };
};

const validateQuery = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      handleValidationError(result);
    }

    req.query = result.data;
    next();
  };
};

const validateParams = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      handleValidationError(result);
    }

    req.params = result.data;
    next();
  };
};

module.exports = { validateBody, validateQuery, validateParams };
