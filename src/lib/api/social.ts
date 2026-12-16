import { apiGet, apiPost, apiPatch, apiDelete } from "./client";
import type {
  AppNotification, Conversation, Coupon, Message, Participant, PublicUser, Review,
  RfqQuote, RfqRequest, Vendor, PaginatedMessages,
} from "@/types/domain";

export const messagingApi = {
  createConversation: (input: {
    type?: "DIRECT" | "GROUP";
    subject?: string;
    participants: { userId?: string; vendorId?: string }[];
  }) => apiPost<Conversation>("/conversations", { type: "DIRECT", ...input }),
  listConversations: () => apiGet<Conversation[]>("/conversations"),
  getConversation: (id: string) => apiGet<Conversation>(`/conversations/${id}`),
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
  users: () => apiGet<PublicUser[]>("/admin/users"),
  user: (id: string) => apiGet<PublicUser>(`/admin/users/${id}`),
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

export const storageApi = {
  upload: async (file: File): Promise<unknown> => {
    const form = new FormData();
    form.append("file", file);
    const { http } = await import("./client");
    const res = await http.post("/storage/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  },
  signedUrl: (path: string) => apiGet<{ url: string }>("/storage/signed-url", { path }),
  remove: (path: string) => {
    void path;
    return apiDelete<unknown>("/storage");
  },
};
