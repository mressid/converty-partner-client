export { ConvertyPartnerClient } from './client';
export type { ImageSource, UploadProductInput, UploadProductResult } from './client';

export type { ConvertyClientConfig } from './config';

export { ConvertyError, ConvertyApiError, ConvertyNetworkError, ConvertyValidationError } from './errors';

export { UploadService } from './services/uploadService';
export { ProductService } from './services/productService';

export type {
  GetUploadUrlRequest,
  GetUploadUrlResponse,
  ProcessAndUploadResponse,
  ImageVariantUrls,
  UploadImageResult,
} from './types/upload';

export type {
  CreateProductPayload,
  CreateProductResponse,
  ProductImage,
  ProductBundles,
  BundleDiscountType,
} from './types/product';

export type { ProductManifest, ProductManifestEntry } from './types/manifest';

export {
  uploadProductsFromManifest,
} from './batch/uploadProductsFromManifest';
export type {
  ProductBatchResult,
  ProductBatchSuccess,
  ProductBatchFailure,
} from './batch/uploadProductsFromManifest';

export { sha256Buffer, sha256File } from './utils/hash';
export { inferMimeType } from './utils/mime';
export { requireEnv } from './utils/env';

import { ConvertyClientConfig } from './config';
import { ConvertyPartnerClient } from './client';

/** Creates a new, independently configured client instance. */
export function createConvertyClient(config: ConvertyClientConfig): ConvertyPartnerClient {
  return new ConvertyPartnerClient(config);
}
