#!/usr/bin/env bun
/**
 * Batch-uploads every product listed in a products.json manifest.
 * Run with --help for full usage details.
 */
import { createConvertyClient } from '../src';
import { uploadProductsFromManifest } from '../src/batch/uploadProductsFromManifest';
import { requireEnv } from '../src/utils/env';

const HELP_TEXT = `
Usage:
  bun run upload [path/to/products.json]

  Defaults to ./examples/products-folder/products.json when no path is given.

Required environment variables (read from .env automatically):
  CONVERTY_TOKEN     JWT sent as the "token" auth cookie.
  CONVERTY_STORE_ID  Store ID to upload images/products into.

Expected manifest + folder layout:
  products-folder/
    products.json     <- JSON array of product entries (see fields below)
    SKU-001/images/*  <- image files for the entry with sku "SKU-001"
    SKU-002/images/*  <- image files for the entry with sku "SKU-002", etc.

products.json entry fields:
  name           string    required
  sku            string    required
  price          number    required
  comparePrice   number    optional
  cost           number    optional
  deliveryPrice  number    optional
  deliveryCost   number    optional
  description    string    optional (HTML allowed)
  categories     string[]  optional, category IDs
  bundles        object    optional, { options: [], discountType: "fixed" }
  imagesDir      string    optional, folder path (relative to products.json)
                           holding this product's image files. Defaults to
                           "<sku>/images" when omitted. All image files
                           directly inside it are uploaded, sorted by
                           filename (first file = primary image).

Behavior:
  - Each product is processed independently: one failing product does not
    stop the rest of the batch.
  - Prints a per-product ✔/✘ line and a final "N/M uploaded" summary.
  - Exits with code 1 if any product failed.

Example products.json:
  [
    {
      "name": "Sample Product",
      "sku": "SKU-001",
      "price": 60,
      "comparePrice": 65,
      "cost": 30,
      "deliveryPrice": 7,
      "deliveryCost": 7,
      "description": "<p>Description</p>",
      "categories": ["<category-id>"],
      "imagesDir": "product-1/images"
    }
  ]
`;

async function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(HELP_TEXT.trim());
    return;
  }

  const manifestPath = process.argv[2] ?? './examples/products-folder/products.json';

  const client = createConvertyClient({
    token: requireEnv('CONVERTY_TOKEN'),
    storeId: requireEnv('CONVERTY_STORE_ID'),
  });

  const results = await uploadProductsFromManifest(client, manifestPath);

  for (const result of results) {
    if (result.status === 'success') {
      console.log(`✔ ${result.entry.name} (${result.entry.sku})`);
    } else {
      console.error(`✘ ${result.entry.name} (${result.entry.sku}):`, result.error);
    }
  }

  const succeeded = results.filter((r) => r.status === 'success').length;
  console.log(`\n${succeeded}/${results.length} products uploaded successfully.`);

  if (succeeded < results.length) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
