import { apiGet, apiPost, apiPatch, apiPut } from "./client";
import type {
  Category, CategoryTreeNode, Product, PublicCategoryNode, PublicProduct, PublicVendor, Variant, Attribute,
} from "@/types/domain";

export const catalogApi = {
  publicCategories: () => apiGet<PublicCategoryNode[]>("/catalog/categories"),
  /** Public vendor directory: ACTIVE vendors with live catalog offers. */
  publicVendors: () => apiGet<PublicVendor[]>("/marketplace/vendors"),
  /** Public marketplace catalog: published products with active offers from active vendors. */
  publicProducts: () => apiGet<PublicProduct[]>("/marketplace/products"),
  publicProduct: (id: string) => apiGet<PublicProduct>(`/marketplace/products/${id}`),
  listProducts: () => apiGet<Product[]>("/catalog/products"),
  getProduct: (id: string) => apiGet<Product>(`/catalog/products/${id}`),
  createProduct: (input: { name: string; primaryCategoryId: string; additionalCategoryIds?: string[] }) =>
    apiPost<Product>("/catalog/products", input),
  updateProduct: (id: string, input: { name?: string; primaryCategoryId?: string; additionalCategoryIds?: string[] }) =>
    apiPatch<Product>(`/catalog/products/${id}`, input),
  publishProduct: (id: string) => apiPost<Product>(`/catalog/products/${id}/publish`, {}),
  archiveProduct: (id: string) => apiPost<Product>(`/catalog/products/${id}/archive`, {}),
  restoreProduct: (id: string) => apiPost<Product>(`/catalog/products/${id}/restore`, {}),
  listVariants: (productId: string) => apiGet<Variant[]>(`/catalog/products/${productId}/variants`),
  getVariant: (productId: string, variantId: string) =>
    apiGet<Variant>(`/catalog/products/${productId}/variants/${variantId}`),
  createVariant: (productId: string, input: { isDefault?: boolean; values: unknown[] }) =>
    apiPost<Variant>(`/catalog/products/${productId}/variants`, input),
  setDefiningAttributes: (productId: string, attributeIds: string[]) =>
    apiPut<unknown>(`/catalog/products/${productId}/variants/defining-attributes`, { attributeIds }),
  getDefiningAttributes: (productId: string) =>
    apiGet<unknown>(`/catalog/products/${productId}/variants/defining-attributes`),
  // Categories (admin: platform.catalog.manage)
  adminCategories: (view: "tree" | "list" = "tree") =>
    apiGet<CategoryTreeNode[]>(`/catalog/categories/admin`, { view }),
  getCategory: (id: string) => apiGet<Category>(`/catalog/categories/${id}`),
  createCategory: (input: { name: string; parentId?: string | null }) =>
    apiPost<Category>("/catalog/categories", input),
  renameCategory: (id: string, name: string) => apiPatch<Category>(`/catalog/categories/${id}`, { name }),
  setCategoryStatus: (id: string, status: "ACTIVE" | "INACTIVE") =>
    apiPatch<Category>(`/catalog/categories/${id}/status`, { status }),
  reparentCategory: (id: string, parentId: string | null) =>
    apiPatch<Category>(`/catalog/categories/${id}/parent`, { parentId }),
  // Attributes
  listAttributes: () => apiGet<Attribute[]>("/catalog/attributes"),
  createAttribute: (input: { name: string }) => apiPost<Attribute>("/catalog/attributes", input),
  addAttributeOption: (id: string, input: { value: string }) =>
    apiPost<unknown>(`/catalog/attributes/${id}/options`, input),
};
