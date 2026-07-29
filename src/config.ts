/**
 * Configuration accepted by {@link ConvertyPartnerClient}.
 */
export interface ConvertyClientConfig {
  /** Raw JWT value. Sent as the `token` cookie on every request — do not include "token=". */
  token: string;

  /** Store ID required by upload/product endpoints. */
  storeId: string;

  /** API base URL. Defaults to the observed production host. */
  baseUrl?: string;

  /** CDN base URL used to build image variant URLs. */
  cdnBaseUrl?: string;

  /** Override for `fetch`, mainly useful for tests. Defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;

  /** Request timeout in milliseconds. Defaults to 30s. */
  requestTimeoutMs?: number;
}

export interface ResolvedConvertyClientConfig extends Required<Omit<ConvertyClientConfig, 'fetchImpl'>> {
  fetchImpl: typeof fetch;
}

export const DEFAULT_BASE_URL = 'https://partner.converty.shop/api/v1';
export const DEFAULT_CDN_BASE_URL = 'https://cdn.converty.shop/images';
export const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;

export function resolveConfig(config: ConvertyClientConfig): ResolvedConvertyClientConfig {
  if (!config.token) {
    throw new Error('ConvertyClientConfig.token is required');
  }
  if (!config.storeId) {
    throw new Error('ConvertyClientConfig.storeId is required');
  }

  return {
    token: config.token,
    storeId: config.storeId,
    baseUrl: config.baseUrl ?? DEFAULT_BASE_URL,
    cdnBaseUrl: config.cdnBaseUrl ?? DEFAULT_CDN_BASE_URL,
    fetchImpl: config.fetchImpl ?? fetch,
    requestTimeoutMs: config.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS,
  };
}
