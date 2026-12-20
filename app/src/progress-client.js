export class ClientProgressError extends Error {
  constructor(code) {
    super(code);
    this.name = 'ClientProgressError';
    this.code = code;
  }
}

export function hasProgressEndpoints(webApp) {
  return typeof webApp?.Serverless?.call === 'function';
}

export function callEndpoint(webApp, name, input = {}) {
  if (!hasProgressEndpoints(webApp)) return Promise.reject(new ClientProgressError('SERVERLESS_UNAVAILABLE'));
  if (typeof name !== 'string' || !/^[A-Za-z][A-Za-z0-9_]*$/.test(name) || !input || typeof input !== 'object' || Array.isArray(input)) {
    return Promise.reject(new ClientProgressError('INVALID_INPUT'));
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      if (!error) {
        resolve(result);
        return;
      }
      const candidate = error.parameters?.code ?? error.type;
      const code = typeof candidate === 'string' && /^[A-Z_]{2,40}$/.test(candidate)
        ? candidate
        : 'SERVERLESS_ERROR';
      reject(new ClientProgressError(code));
    };

    try {
      webApp.Serverless.call(name, input, finish);
    } catch {
      finish(new Error('Serverless call failed'));
    }
  });
}
