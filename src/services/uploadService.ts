import { ResolvedConvertyClientConfig } from '../config';
import { HttpClient } from '../http/httpClient';
import {
  GetUploadUrlRequest,
  GetUploadUrlResponse,
  ImageVariantUrls,
  ProcessAndUploadResponse,
  UploadImageResult,
} from '../types/upload';

export interface UploadImageBufferInput {
  /** Raw image bytes. */
  buffer: Buffer;
  /** Filename sent in the multipart body (used for content-disposition, not for hashing). */
  filename: string;
  mimeType: string;
  /** Overrides the client-level storeId for this call. */
  storeId?: string;
  /**
   * When true (default) and the server reports `isDuplicate: true`, the binary upload step
   * (STEP 3) is skipped since the image is presumably already stored.
   *
   * INFERRED: this optimization is not confirmed by the API contract — it is a reasonable
   * reading of `isDuplicate`, not an observed behavior. Set to `false` to always upload.
   */
  skipUploadWhenDuplicate?: boolean;
}

/**
 * Implements the three-step image upload flow:
 *   1. hash the file (caller/client does this)
 *   2. POST /upload/getUploadUrl
 *   3. POST the binary to the returned uploadUrl
 */
export class UploadService {
  constructor(private readonly http: HttpClient, private readonly config: ResolvedConvertyClientConfig) {}

  /** STEP 2: request an upload URL (and duplicate status) for a given content hash. */
  async getUploadUrl(request: GetUploadUrlRequest): Promise<GetUploadUrlResponse> {
    return this.http.requestJson<GetUploadUrlResponse>({
      path: '/upload/getUploadUrl',
      json: request,
    });
  }

  /**
   * STEP 3: upload the binary to a previously obtained `uploadUrl`.
   *
   * The response shape of this endpoint is unconfirmed; callers should treat the returned
   * value as opaque (see {@link ProcessAndUploadResponse}).
   */
  async uploadImageBinary(
    uploadUrl: string,
    buffer: Buffer,
    filename: string,
    mimeType: string,
  ): Promise<ProcessAndUploadResponse> {
    const form = new FormData();
    form.append('image', new Blob([new Uint8Array(buffer)], { type: mimeType }), filename);

    return this.http.requestJson<ProcessAndUploadResponse>({
      path: uploadUrl,
      form,
    });
  }

  /** Builds the three CDN size-variant URLs for a given content hash. Pattern confirmed via observation. */
  buildImageVariantUrls(hash: string): ImageVariantUrls {
    return {
      lg: `${this.config.cdnBaseUrl}/${hash}_lg.webp`,
      md: `${this.config.cdnBaseUrl}/${hash}_md.webp`,
      sm: `${this.config.cdnBaseUrl}/${hash}_sm.webp`,
    };
  }

  /** Runs the full upload flow (steps 2-3 plus URL derivation) for image bytes whose hash is already known. */
  async uploadImage(hash: string, input: UploadImageBufferInput): Promise<UploadImageResult> {
    const storeId = input.storeId ?? this.config.storeId;
    const skipUploadWhenDuplicate = input.skipUploadWhenDuplicate ?? true;

    const { isDuplicate, uploadUrl } = await this.getUploadUrl({
      imageHash: hash,
      mimeType: input.mimeType,
      storeId,
    });

    let uploadResponse: ProcessAndUploadResponse | undefined;
    if (!isDuplicate || !skipUploadWhenDuplicate) {
      uploadResponse = await this.uploadImageBinary(uploadUrl, input.buffer, input.filename, input.mimeType);
    }

    return {
      hash,
      isDuplicate,
      mimeType: input.mimeType,
      images: this.buildImageVariantUrls(hash),
      uploadResponse,
    };
  }
}
