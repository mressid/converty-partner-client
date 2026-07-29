/**
 * Example: upload a single product with one or more images.
 *
 * For batch uploads driven by a products.json manifest + per-product image folders, see
 * scripts/upload-products.ts (`bun run upload`) instead.
 *
 * Copy .env.example to .env, fill in CONVERTY_TOKEN and CONVERTY_STORE_ID, then run:
 *   bun run example
 *
 * Bun loads .env automatically — no extra setup needed.
 */
import { createConvertyClient } from '../src';
import { requireEnv } from '../src/utils/env';

const client = createConvertyClient({
  token: requireEnv('CONVERTY_TOKEN'),
  storeId: requireEnv('CONVERTY_STORE_ID'),
});

async function main() {
  const result = await client.uploadProduct({
    images: ['./image.png'],
    product: {
      name: 'Product Example upload',
      sku: 'SKU123',
      price: 60,
      comparePrice: 60,
      cost: 30,
      deliveryPrice: 7,
      deliveryCost: 7,
      description: '<p>Description</p>',
    },
  });

  console.log('Uploaded images:', result.images);
  console.log('Created product:', result.product);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
