/**
 * Middleware validasi payload request menggunakan skema Zod.
 */
export function validate(schemas) {
  return (req, res, next) => {
    const errors = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        errors.push(...formatZodIssues(parsed.error.issues, 'params'));
      } else {
        req.params = parsed.data;
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        errors.push(...formatZodIssues(parsed.error.issues, 'query'));
      } else {
        req.query = parsed.data;
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        errors.push(...formatZodIssues(parsed.error.issues, 'body'));
      } else {
        req.body = parsed.data;
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: errors[0].message || 'Data yang dikirim tidak valid.',
          details: errors,
        },
      });
    }

    return next();
  };
}

function formatZodIssues(issues, location) {
  return issues.map((issue) => ({
    location,
    path: issue.path.join('.'),
    message: issue.message,
  }));
}
