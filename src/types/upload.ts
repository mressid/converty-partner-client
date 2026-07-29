/** Request body for POST /upload/getUploadUrl. Confirmed via network inspection. */
export interface GetUploadUrlRequest {
  imageHash: string;
  mimeType: string;
  storeId: string;
}

/** Response body for POST /upload/getUploadUrl. Confirmed via network inspection. */
export interface GetUploadUrlResponse {
  isDuplicate: boolean;
  uploadUrl: string;
}

/**
 * Response body for POST /process-and-upload.
 *
 * INFERRED: the actual response shape was never observed. This type is deliberately loose
 * (an opaque record) so consumers don't rely on unconfirmed fields. Replace with a precise
 * type once a real response has been captured.
 */
export type ProcessAndUploadResponse = Record<string, unknown>;

/** The three CDN-hosted size variants generated for every uploaded image. */
export interface ImageVariantUrls {
  lg: string;
  md: string;
  sm: string;
}

/** Result of running the full per-image upload flow (hash -> getUploadUrl -> upload -> URLs). */
export interface UploadImageResult {
  hash: string;
  isDuplicate: boolean;
  mimeType: string;
  images: ImageVariantUrls;
  /** Present only when the binary upload step actually ran (i.e. not a duplicate). */
  uploadResponse?: ProcessAndUploadResponse;
}
