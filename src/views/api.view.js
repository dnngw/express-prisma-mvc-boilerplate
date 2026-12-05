export class ApiView {
  static success(res, { statusCode = 200, message = 'Success', data = null, meta = null } = {}) {
    const payload = {
      success: true,
      message,
      data,
    };

    if (meta !== null) {
      payload.meta = meta;
    }

    return res.status(statusCode).json(payload);
  }

  static created(res, { message = 'Resource created successfully', data = null } = {}) {
    return ApiView.success(res, { statusCode: 201, message, data });
  }

  static paginated(
    res,
    { message = 'Success', data = [], page = 1, limit = 10, total = 0 } = {},
  ) {
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return ApiView.success(res, {
      statusCode: 200,
      message,
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    });
  }

  static error(res, { statusCode = 500, message = 'Internal server error', errors = null } = {}) {
    const payload = {
      success: false,
      message,
    };

    if (errors !== null) {
      payload.errors = errors;
    }

    return res.status(statusCode).json(payload);
  }
}
