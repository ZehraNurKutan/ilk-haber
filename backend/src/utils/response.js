function ok(res, data, statusCode = 200) {
  return res.status(statusCode).json({ success: true, data });
}

function fail(res, statusCode, message, errorDetail) {
  const body = {
    success: false,
    message,
    ...(errorDetail ? { error: errorDetail } : {})
  };
  return res.status(statusCode).json(body);
}

module.exports = { ok, fail };
