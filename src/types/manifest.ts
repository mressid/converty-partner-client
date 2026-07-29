import { CreateProductPayload } from './product';

/**
 * One entry in a products.json manifest, consumed by uploadProductsFromManifest.
 *
 * All CreateProductPayload fields apply except `images`, which is derived automatically by
 * scanning `imagesDir` for image files.
 */
export interface ProductManifestEntry extends Omit<CreateProductPayload, 'images'> {
  /**
   * Directory containing this product's image files, relative to the manifest file's location.
   * All image files directly inside it (non-recursive) are uploaded, sorted by filename, in that
   * order (the first file becomes the primary/first image).
   *
   * Optional — when omitted, defaults to "<sku>/images".
   */
  imagesDir?: string;
}

/** Top-level shape of a products.json manifest: an ordered list of products to create. */
export type ProductManifest = ProductManifestEntry[];
