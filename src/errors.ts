/**
 * Base class for all errors raised by this client.
 */
export class ConvertyError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Raised when the Converty API responds with a non-2xx status code.
 */
export class ConvertyApiError extends ConvertyError {
  constructor(
    message: string,
    public readonly status: number,
    public readonly url: string,
    public readonly responseBody: unknown,
  ) {
    super(message);
  }
}

/**
 * Raised when the request never reaches the server (DNS, TCP, TLS, timeout, abort, etc.).
 */
export class ConvertyNetworkError extends ConvertyError {
  constructor(message: string, public readonly url: string, options?: { cause?: unknown }) {
    super(message, options);
  }
}

/**
 * Raised when input supplied by the caller is invalid before any network call is made.
 */
export class ConvertyValidationError extends ConvertyError {}
