import { apiGet, apiPost, apiPatch, apiPut, apiDelete } from "./client";
import type {
  Cart, Inventory, Order, Shipment, Vendor, VendorListing, ShippingRate, VendorMembershipSummary,
} from "@/types/domain";

export const vendorsApi = {
  /** Vendor organizations the authenticated user is an active member of. */
  mine: () => apiGet<VendorMembershipSummary[]>("/vendors/mine"),
  create: (input: { name: string; description?: string; contactEmail?: string; phone?: string }) =>
    apiPost<Vendor>("/vendors", input),
  listListings: (vendorId: string) => apiGet<VendorListing[]>(`/vendors/${vendorId}/listings`),
  getListing: (vendorId: string, listingId: string) =>
    apiGet<VendorListing>(`/vendors/${vendorId}/listings/${listingId}`),
  createListing: (vendorId: string, input: { variantId: string; price: number; currency: string }) =>
    apiPost<VendorListing>(`/vendors/${vendorId}/listings`, input),
  setListingStatus: (vendorId: string, listingId: string, status: "ACTIVE" | "INACTIVE") =>
    apiPatch<VendorListing>(`/vendors/${vendorId}/listings/${listingId}/status`, { status }),
  deleteListing: (vendorId: string, listingId: string) =>
    apiDelete<unknown>(`/vendors/${vendorId}/listings/${listingId}`),
  inventory: (vendorId: string, listingId: string) =>
    apiGet<Inventory>(`/vendors/${vendorId}/listings/${listingId}/inventory`),
  setInventory: (vendorId: string, listingId: string, quantity: number) =>
    apiPost<Inventory>(`/vendors/${vendorId}/listings/${listingId}/inventory`, { quantity }),
  adjustInventory: (vendorId: string, listingId: string, delta: number) =>
    apiPatch<Inventory>(`/vendors/${vendorId}/listings/${listingId}/inventory/adjust`, { delta }),
  shippingRates: (vendorId: string) => apiGet<ShippingRate[]>(`/vendors/${vendorId}/shipping-rates`),
  upsertShippingRate: (vendorId: string, currency: string, fee: number) =>
    apiPut<ShippingRate>(`/vendors/${vendorId}/shipping-rates/${currency}`, { fee }),
  deleteShippingRate: (vendorId: string, currency: string) =>
    apiDelete<unknown>(`/vendors/${vendorId}/shipping-rates/${currency}`),
  getShipment: (vendorId: string, vendorOrderId: string) =>
    apiGet<Shipment>(`/vendors/${vendorId}/orders/${vendorOrderId}/shipment`),
  createShipment: (vendorId: string, vendorOrderId: string, input: { carrier?: string; trackingNumber?: string }) =>
    apiPost<Shipment>(`/vendors/${vendorId}/orders/${vendorOrderId}/shipment`, input),
  updateShipment: (vendorId: string, vendorOrderId: string, input: { status: string; carrier?: string; trackingNumber?: string }) =>
    apiPatch<Shipment>(`/vendors/${vendorId}/orders/${vendorOrderId}/shipment`, input),
};

export const cartApi = {
  get: () => apiGet<Cart>("/cart"),
  clear: () => apiDelete<Cart>("/cart"),
  add: (listingId: string, quantity: number) => apiPost<Cart>("/cart/items", { listingId, quantity }),
  updateItem: (itemId: string, quantity: number) => apiPatch<Cart>(`/cart/items/${itemId}`, { quantity }),
  removeItem: (itemId: string) => apiDelete<Cart>(`/cart/items/${itemId}`),
};

export const ordersApi = {
  checkout: (couponCode?: string) =>
    apiPost<Order>("/orders/checkout", couponCode ? { couponCode } : {}),
  list: () => apiGet<Order[]>("/orders"),
  get: (id: string) => apiGet<Order>(`/orders/${id}`),
  cancel: (id: string) => apiPost<Order>(`/orders/${id}/cancel`, {}),
};

export const paymentsApi = {
  capture: (orderId: string, idempotencyKey?: string) =>
    apiPost<unknown>(`/payments/orders/${orderId}/capture`, idempotencyKey ? { idempotencyKey } : {}),
  refund: (orderId: string) => apiPost<unknown>(`/payments/orders/${orderId}/refund`, {}),
  reconcileRefund: (refundId: string) => apiPost<unknown>(`/payments/refunds/${refundId}/reconcile`, {}),
};
