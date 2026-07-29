import { ResolvedConvertyClientConfig } from '../config';
import { ConvertyApiError, ConvertyNetworkError } from '../errors';

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** Path relative to `baseUrl` (e.g. "/upload/getUploadUrl"), or a fully-qualified URL. */
  path: string;
  /** JSON body. Mutually exclusive with `form`. */
  json?: unknown;
  /** multipart/form-data body. Content-Type (with boundary) is set automatically — never set it manually. */
  form?: FormData;
  headers?: Record<string, string>;
}

/**
 * Thin wrapper around `fetch` that centralizes auth cookie injection, timeout handling,
 * and translation of transport/HTTP failures into typed errors.
 */
export class HttpClient {
  constructor(private readonly config: ResolvedConvertyClientConfig) {}

  private resolveUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    return `${this.config.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  private buildHeaders(extra?: Record<string, string>): Record<string, string> {
    // Full header set copied verbatim from confirmed browser traffic against this API, since it
    // is cookie-authenticated and may gate on Origin/Referer/Sec-Fetch-* for CSRF purposes.
    // Derived from baseUrl (not hardcoded) so a custom baseUrl (e.g. staging) still matches.
    const origin = new URL(this.config.baseUrl).origin;

    return {
      Cookie: `token=${this.config.token}`,
      Accept: 'application/json, text/plain, */*',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br, zstd',
      'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64; rv:152.0) Gecko/20100101 Firefox/152.0',
      Origin: origin,
      Referer: `${origin}/products`,
      Referrer: origin,
      'Sec-Fetch-Dest': 'empty',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Site': 'same-origin',
      Connection: 'keep-alive',
      Priority: 'u=0',
      TE: 'trailers',
      ...extra,
    };
  }

  /**
   * Performs the request and returns the raw `Response`. Callers decide how to parse the body,
   * which matters for endpoints like `process-and-upload` whose response shape is unconfirmed.
   */
  async requestRaw(options: RequestOptions): Promise<Response> {
    const url = this.resolveUrl(options.path);
    const method = options.method ?? (options.json || options.form ? 'POST' : 'GET');

    const headers = this.buildHeaders(options.headers);
    let body: BodyInit | undefined;

    if (options.json !== undefined && options.form !== undefined) {
      throw new ConvertyNetworkError('Cannot set both json and form body on the same request', url);
    }

    if (options.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(options.json);
    } else if (options.form !== undefined) {
      // Intentionally do NOT set Content-Type: fetch/undici computes the multipart
      // boundary and sets the header itself when given a FormData body.
      body = options.form;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.requestTimeoutMs);

    try {
      return await this.config.fetchImpl(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new ConvertyNetworkError(
          `Request to ${url} timed out after ${this.config.requestTimeoutMs}ms`,
          url,
          { cause: error },
        );
      }
      throw new ConvertyNetworkError(`Request to ${url} failed: ${(error as Error).message}`, url, {
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Performs the request and parses the response as JSON, throwing {@link ConvertyApiError}
   * for non-2xx responses.
   */
  async requestJson<T>(options: RequestOptions): Promise<T> {
    const response = await this.requestRaw(options);
    const url = this.resolveUrl(options.path);
    const rawBody = await response.text();
    const parsedBody = rawBody.length > 0 ? safeJsonParse(rawBody) : undefined;

    if (!response.ok) {
      throw new ConvertyApiError(
        `Converty API request to ${url} failed with status ${response.status}`,
        response.status,
        url,
        parsedBody ?? rawBody,
      );
    }

    return parsedBody as T;
  }
}

function safeJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
