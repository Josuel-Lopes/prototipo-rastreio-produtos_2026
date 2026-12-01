class HttpError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

function json(status, data, headers = {}) {
  return {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  };
}

function error(status, message, headers = {}) {
  return json(status, { error: message }, headers);
}

module.exports = { HttpError, json, error };
