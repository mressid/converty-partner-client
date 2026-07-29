import { HttpClient } from '../http/httpClient';
import { CreateProductPayload, CreateProductResponse } from '../types/product';

/** Implements product creation against POST /product. */
export class ProductService {
  constructor(private readonly http: HttpClient) {}

  async createProduct(payload: CreateProductPayload): Promise<CreateProductResponse> {
    const body: CreateProductPayload = {
      newVariants: [],
      videos: [],
      mediaOrder: [],
      bundles: { options: [], discountType: 'fixed' },
      ...payload,
    };

    return this.http.requestJson<CreateProductResponse>({
      path: '/product',
      json: body,
    });
  }
}
