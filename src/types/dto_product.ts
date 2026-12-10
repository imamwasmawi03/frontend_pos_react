// ===== Entity =====
export interface Product {
  id: number;
  /** Legacy: toko asal. Produk master dimiliki owner, bukan satu toko. */
  store_id: number | null;
  /** Pemilik master product (role OWNER). */
  owner_id: number | null;
  category_id: number;
  name: string;
  sku: string;
  barcode: string;
  /** Path publik gambar produk; `null` bila produk tanpa gambar. */
  image_url: string | null;
  purchase_price: string;
  selling_price: string;
  created_at: string;
  updated_at: string;
}

// ===== Pagination =====
export interface Pagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

// ===== Params =====
export type OrderDirection = "asc" | "desc";

export interface ProductListParams {
  page?: number;
  page_size?: number;
  search?: string;
  /** Filter produk yang di-assign (aktif) ke toko tertentu. */
  store_id?: number;
  category_id?: number;
  /** Filter pemilik master data (hanya SUPER_ADMIN). */
  owner_id?: number;
  order_by?: string; // contoh: "id", "name", "selling_price", "created_at"
  order_direction?: OrderDirection;
}

// ===== Request Body =====
export interface CreateProductDto {
  barcode: string;
  category_id: number;
  name: string;
  purchase_price: string; // harga dikirim sebagai string
  selling_price: string; // harga dikirim sebagai string
  sku: string;
  /** Legacy opsional; service mengabaikannya (produk dimiliki owner). */
  store_id?: number;
  /** Hanya SUPER_ADMIN yang boleh menentukan owner. */
  owner_id?: number;
  /** Path/URL gambar produk (opsional). */
  image_url?: string | null;
}

export type UpdateProductDto = Partial<CreateProductDto> & {
  /** Hapus gambar produk yang sedang dipakai. */
  remove_image?: boolean;
};

/** Body create/update: JSON biasa atau multipart saat mengirim file gambar. */
export type ProductMutationBody = CreateProductDto | UpdateProductDto | FormData;

export interface UpdateProductArgs {
  id: number;
  data: ProductMutationBody;
}

// ===== Response =====
export interface ProductListResponse {
  status: string;
  data: Product[];
  pagination: Pagination;
}

export interface ProductResponse {
  status: string;
  message?: string;
  /** Beberapa endpoint lama mengembalikan `data`. */
  data?: Product;
  /** Endpoint product saat ini mengembalikan `product`. */
  product?: Product;
}

export interface DeleteProductResponse {
  status: string;
  message?: string;
}
