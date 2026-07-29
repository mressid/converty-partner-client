import { readdir, readFile } from 'node:fs/promises';
import { dirname, extname, join } from 'node:path';

import { ConvertyPartnerClient, UploadProductResult } from '../client';
import { ConvertyValidationError } from '../errors';
import { ProductManifest, ProductManifestEntry } from '../types/manifest';

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

export interface ProductBatchSuccess {
  status: 'success';
  entry: ProductManifestEntry;
  result: UploadProductResult;
}

export interface ProductBatchFailure {
  status: 'error';
  entry: ProductManifestEntry;
  error: unknown;
}

export type ProductBatchResult = ProductBatchSuccess | ProductBatchFailure;

/** Reads a products.json manifest and creates every listed product, uploading its images first. */
export async function uploadProductsFromManifest(
  client: ConvertyPartnerClient,
  manifestPath: string,
): Promise<ProductBatchResult[]> {
  const manifestDir = dirname(manifestPath);
  const manifest = await readManifest(manifestPath);

  const results: ProductBatchResult[] = [];

  for (const entry of manifest) {
    try {
      const { imagesDir, ...product } = entry;
      const images = await listImageFiles(join(manifestDir, imagesDir ?? join(entry.sku, 'images')));

      const result = await client.uploadProduct({ images, product });
      results.push({ status: 'success', entry, result });
    } catch (error) {
      results.push({ status: 'error', entry, error });
    }
  }

  return results;
}

async function readManifest(manifestPath: string): Promise<ProductManifest> {
  const raw = await readFile(manifestPath, 'utf-8');
  const parsed: unknown = JSON.parse(raw);

  if (!Array.isArray(parsed)) {
    throw new ConvertyValidationError(`Manifest at ${manifestPath} must be a JSON array of products`);
  }

  return parsed as ProductManifest;
}

async function listImageFiles(imagesDir: string): Promise<string[]> {
  const entries = await readdir(imagesDir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase()))
    .map((entry) => entry.name)
    .sort();

  if (files.length === 0) {
    throw new ConvertyValidationError(`No image files found in ${imagesDir}`);
  }

  return files.map((file) => join(imagesDir, file));
}
