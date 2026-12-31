import { apiGet, apiPost, apiPatch, apiDelete } from "./client";
import type {
  AdminPlatformRole, AdminUserRoles, AdminUserRow, AppNotification, Conversation, Coupon,
  Message, MessagingContact, Participant, Review, RfqQuote, RfqRequest, StorageFile, Vendor, PaginatedMessages,
} from "@/types/domain";

export const messagingApi = {
  createConversation: (input: {
    type?: "DIRECT" | "GROUP";
    subject?: string;
    participants: { userId?: string; vendorId?: string }[];
  }) => apiPost<Conversation>("/conversations", { type: "DIRECT", ...input }),
  contacts: () => apiGet<MessagingContact[]>("/conversations/contacts"),
  listConversations: () => apiGet<Conversation[]>("/conversations"),
  getConversation: (id: string) => apiGet<{ conversation: Conversation; participants: Participant[] }>(`/conversations/${id}`),
  listMessages: (id: string, cursor?: string) => apiGet<PaginatedMessages>(`/conversations/${id}/messages`, { cursor }),
  sendMessage: (id: string, body: string) => apiPost<Message>(`/conversations/${id}/messages`, { body }),
  markRead: (id: string) => apiPost<unknown>(`/conversations/${id}/read`, {}),
  participants: (id: string) => apiGet<Participant[]>(`/conversations/${id}/participants`),
};

export const notificationsApi = {
  list: () => apiGet<AppNotification[]>("/notifications"),
  markRead: (id: string) => apiPatch<unknown>(`/notifications/${id}/read`, {}),
  markAllRead: () => apiPost<unknown>("/notifications/read-all", {}),
};

export const rfqApi = {
  create: (input: { subject: string; description?: string }) => apiPost<RfqRequest>("/rfq/requests", input),
  list: () => apiGet<RfqRequest[]>("/rfq/requests"),
  get: (id: string) => apiGet<RfqRequest>(`/rfq/requests/${id}`),
  submitQuote: (id: string, input: { vendorId: string; price: number; message?: string }) =>
    apiPost<RfqQuote>(`/rfq/requests/${id}/quotes`, input),
  acceptQuote: (id: string, quoteId: string) => apiPatch<unknown>(`/rfq/requests/${id}/quotes/${quoteId}/accept`, {}),
  close: (id: string) => apiPatch<unknown>(`/rfq/requests/${id}/close`, {}),
};

export const reviewsApi = {
  create: (orderItemId: string, input: { rating: number; comment?: string }) =>
    apiPost<Review>(`/reviews/items/${orderItemId}`, input),
  mine: () => apiGet<Review[]>("/reviews"),
};

export const couponsApi = {
  list: () => apiGet<Coupon[]>("/coupons"),
  create: (input: {
    code: string; discountType: "PERCENTAGE" | "FIXED_AMOUNT"; discountValue: number;
    maxRedemptions?: number | null; perUserLimit?: number | null; startsAt?: string | null; endsAt?: string | null;
  }) => apiPost<Coupon>("/coupons", input),
  deactivate: (id: string) => apiPatch<Coupon>(`/coupons/${id}/deactivate`, {}),
};

export const adminApi = {
  dashboard: () => apiGet<Record<string, unknown>>("/admin/dashboard"),
  users: () => apiGet<AdminUserRow[]>("/admin/users"),
  user: (id: string) => apiGet<AdminUserRow>(`/admin/users/${id}`),
  userRoles: (id: string) => apiGet<AdminUserRoles>(`/admin/users/${id}/roles`),
  platformRoles: () => apiGet<AdminPlatformRole[]>("/admin/platform-roles"),
  assignRole: (id: string, roleKey: string) => apiPost<unknown>(`/admin/users/${id}/roles`, { roleKey }),
  removeRole: (id: string, roleKey: string) => apiDelete<unknown>(`/admin/users/${id}/roles/${encodeURIComponent(roleKey)}`),
  suspendUser: (id: string) => apiPost<unknown>(`/admin/users/${id}/suspend`, {}),
  reactivateUser: (id: string) => apiPost<unknown>(`/admin/users/${id}/reactivate`, {}),
  vendors: () => apiGet<Vendor[]>("/admin/vendors"),
  orders: () => apiGet<Record<string, unknown>[]>("/admin/orders"),
  payments: () => apiGet<Record<string, unknown>[]>("/admin/payments"),
  refunds: () => apiGet<Record<string, unknown>[]>("/admin/refunds"),
  shipments: () => apiGet<Record<string, unknown>[]>("/admin/shipments"),
  catalog: () => apiGet<Record<string, unknown>>("/admin/catalog"),
  securityEvents: () => apiGet<Record<string, unknown>[]>("/admin/security-events"),
};

export const contactApi = {
  send: (input: { name: string; email: string; subject?: string; message: string }) =>
    apiPost<{ received: boolean }>("/contact", input),
};

export const storageApi = {
  upload: async (file: File): Promise<{ path: string }> => {
    const form = new FormData();
    form.append("file", file);
    const { http } = await import("./client");
    const res = await http.post("/storage/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  },
  list: () => apiGet<StorageFile[]>("/storage/files"),
  signedUrl: (path: string) => apiGet<{ url: string }>("/storage/signed-url", { path }),
  // The backend reads the storage path from the query string on DELETE /storage.
  remove: (path: string) => apiDelete<unknown>(`/storage?path=${encodeURIComponent(path)}`),
};
