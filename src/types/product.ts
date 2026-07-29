import { ImageVariantUrls } from './upload';

/**
 * INFERRED: only "fixed" was observed in the sample payload. Other values (e.g. "percentage")
 * are plausible but unconfirmed — kept as a widened string type to avoid over-constraining callers.
 */
export type BundleDiscountType = 'fixed' | (string & {});

export interface ProductBundles {
  options: unknown[];
  discountType: BundleDiscountType;
}

/** An image reference as embedded in a product's `images` array. */
export type ProductImage = ImageVariantUrls;

/**
 * Payload for POST /product, based on the observed request body.
 * Fields are typed from the single confirmed example; adjust as more variants are observed.
 */
export interface CreateProductPayload {
  name: string;
  sku: string;
  price: number;
  comparePrice?: number;
  cost?: number;
  deliveryPrice?: number;
  deliveryCost?: number;
  description?: string;
  /** Category IDs. Confirmed via observed traffic (single-element example). */
  categories?: string[];
  images: ProductImage[];
  /** INFERRED default: []. Structure of populated variants is unconfirmed. */
  newVariants?: unknown[];
  /** INFERRED default: []. */
  videos?: unknown[];
  /** INFERRED default: []. */
  mediaOrder?: unknown[];
  bundles?: ProductBundles;
}

/**
 * INFERRED: the response shape for POST /product was not shown in the observed traffic.
 * Kept as an opaque record until a real response is captured.
 */
export type CreateProductResponse = Record<string, unknown>;
