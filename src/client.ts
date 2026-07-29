import { basename } from 'node:path';
import { readFile } from 'node:fs/promises';

import { ConvertyClientConfig, resolveConfig, ResolvedConvertyClientConfig } from './config';
import { HttpClient } from './http/httpClient';
import { UploadService } from './services/uploadService';
import { ProductService } from './services/productService';
import { sha256Buffer } from './utils/hash';
import { inferMimeType } from './utils/mime';
import { ConvertyValidationError } from './errors';
import { CreateProductPayload, CreateProductResponse } from './types/product';
import { UploadImageResult } from './types/upload';

/** A single image: a file path on disk, or raw bytes with an explicit filename/MIME type. */
export type ImageSource = string | { buffer: Buffer; fileName: string; mimeType?: string };

export interface UploadProductInput {
  /** One or more images, uploaded in order. The product's `images` array follows this order. */
  images: ImageSource[];
  /** Product fields. `images` is populated automatically from the uploaded images. */
  product: Omit<CreateProductPayload, 'images'>;
  /** Overrides the client-level storeId for this call. */
  storeId?: string;
}

export interface UploadProductResult {
  images: UploadImageResult[];
  product: CreateProductResponse;
}

interface ResolvedImage {
  buffer: Buffer;
  filename: string;
  mimeType: string;
}

/**
 * High-level client for the Converty Partner API.
 *
 * Use `client.uploads` / `client.products` directly for fine-grained control, or
 * `client.uploadProduct(...)` for the common "upload images, then create the product" flow.
 */
export class ConvertyPartnerClient {
  private readonly config: ResolvedConvertyClientConfig;
  readonly uploads: UploadService;
  readonly products: ProductService;

  constructor(config: ConvertyClientConfig) {
    this.config = resolveConfig(config);
    const http = new HttpClient(this.config);
    this.uploads = new UploadService(http, this.config);
    this.products = new ProductService(http);
  }

  /**
   * Convenience flow: hash + upload each image (sequentially, to avoid bursting the upload
   * endpoint), then create the product referencing all of them in order.
   */
  async uploadProduct(input: UploadProductInput): Promise<UploadProductResult> {
    if (input.images.length === 0) {
      throw new ConvertyValidationError('uploadProduct requires at least one image');
    }

    const resolvedImages = await Promise.all(input.images.map((image) => this.resolveImage(image)));

    const uploadedImages: UploadImageResult[] = [];
    for (const resolved of resolvedImages) {
      const hash = sha256Buffer(resolved.buffer);
      const uploaded = await this.uploads.uploadImage(hash, {
        buffer: resolved.buffer,
        filename: resolved.filename,
        mimeType: resolved.mimeType,
        storeId: input.storeId,
      });
      uploadedImages.push(uploaded);
    }

    const product = await this.products.createProduct({
      ...input.product,
      images: uploadedImages.map((uploaded) => uploaded.images),
    });

    return { images: uploadedImages, product };
  }

  private async resolveImage(image: ImageSource): Promise<ResolvedImage> {
    if (typeof image === 'string') {
      const buffer = await readFile(image);
      return { buffer, filename: basename(image), mimeType: inferMimeType(image) };
    }

    return {
      buffer: image.buffer,
      filename: image.fileName,
      mimeType: image.mimeType ?? inferMimeType(image.fileName),
    };
  }
}
