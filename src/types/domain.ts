/** Domain shapes observed from the NestJS backend (controllers/services + OpenAPI DTOs). Money fields arrive as decimal strings. */
export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  emailVerifiedAt: string | null;
  createdAt: string;
  phone?: unknown;
  avatarUrl?: unknown;
  /** Platform permission keys granted to the user. Empty array when none. */
  permissions?: string[];
  /** Platform role keys assigned to the user. Empty array when none. */
  platformRoles?: string[];
}

export const PLATFORM_ADMIN_VIEW = "platform.admin.view";
export const PLATFORM_ADMIN_MANAGE = "platform.admin.manage";
export const PLATFORM_CATALOG_MANAGE = "platform.catalog.manage";
export const PLATFORM_USERS_MANAGE = "platform.users.manage";
export const PLATFORM_VENDORS_MANAGE = "platform.vendors.manage";
export const PLATFORM_ORDERS_MANAGE = "platform.orders.manage";
export const PLATFORM_PAYMENTS_MANAGE = "platform.payments.manage";
export const PLATFORM_COUPONS_MANAGE = "platform.coupons.manage";
export const PLATFORM_SECURITY_MANAGE = "platform.security.manage";
export const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

export interface AdminPlatformPermission {
  key: string;
  description: string | null;
}

export interface AdminPlatformRole {
  id: string;
  key: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: { platformPermission: AdminPlatformPermission }[];
}

export interface AdminUserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  createdAt: string;
  platformRoles?: { key: string; name: string }[];
}

export interface AdminUserRoles {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  platformRoles: {
    platformRole: {
      id: string;
      key: string;
      name: string;
      description: string | null;
      isSystem: boolean;
      permissions: { platformPermission: AdminPlatformPermission }[];
    };
  }[];
  vendorMemberships?: {
    vendor: { id: string; name: string; slug: string; status: string };
    roles: { vendorRole: { id: string; key: string; name: string; isSystem: boolean; isOwner: boolean } }[];
  }[];
}

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicCategoryNode {
  id: string;
  name: string;
  parentId: string | null;
  children: PublicCategoryNode[];
}

export interface CategoryTreeNode extends Category {
  children?: CategoryTreeNode[];
}

export interface Product {
  id: string;
  name: string;
  primaryCategoryId: string;
  additionalCategoryIds: string[];
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
}

export interface PublicOffer {
  id: string;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
  variantId: string;
  price: number;
  currency: string;
  inStock: boolean;
  availableQuantity: number;
}

export interface PublicProduct {
  id: string;
  name: string;
  primaryCategoryId: string;
  additionalCategoryIds: string[];
  status: "PUBLISHED";
  offers: PublicOffer[];
  variants: { id: string; isDefault: boolean }[];
  createdAt: string;
  updatedAt: string;
}

export interface VariantValue {
  attributeId?: string;
  attributeOptionId?: string;
  value?: string;
  [key: string]: unknown;
}

export interface Variant {
  id: string;
  productId: string;
  isDefault: boolean;
  status: "ACTIVE" | "INACTIVE";
  identityKey: string;
  values: VariantValue[];
  createdAt: string;
  updatedAt: string;
  product?: Product;
}

export interface Vendor {
  id: string;
  name: string;
  slug: string;
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE";
  contactEmail: string | null;
  phone: string | null;
  description: string | null;
  createdAt: string;
}

/** GET /vendors/mine — vendor organizations the current user belongs to. */
export interface VendorMembershipSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: "PENDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE";
  roles: { key: string; name: string; isOwner: boolean }[];
}

/** GET /marketplace/vendors — public directory card. */
export interface PublicVendor {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
  offerCount: number;
}

export interface VendorListing {
  id: string;
  vendorId: string;
  variantId: string;
  price: string;
  currency: string;
  status: "ACTIVE" | "INACTIVE";
  createdAt: string;
  updatedAt: string;
  variant?: Variant;
  inventory?: Inventory | null;
}

export interface Inventory {
  id?: string;
  listingId?: string;
  quantity: number;
  reserved?: number;
  updatedAt?: string;
}

export interface ShippingRate {
  id?: string;
  vendorId?: string;
  currency: string;
  fee: string;
}

export interface CartItem {
  id: string;
  cartId?: string;
  listingId: string;
  quantity: number;
}

export interface Cart {
  id: string;
  userId?: string;
  items: CartItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface OrderItem {
  id: string;
  orderId?: string;
  vendorOrderId?: string;
  listingId: string;
  vendorId: string;
  productName?: string;
  quantity: number;
  unitPrice: string;
  discountAmount?: string;
  lineTotal?: string;
}

export interface Shipment {
  id: string;
  vendorOrderId?: string;
  status: string;
  carrier?: string | null;
  trackingNumber?: string | null;
  createdAt?: string;
}

export interface VendorOrder {
  id: string;
  orderId?: string;
  vendorId: string;
  status: string;
  currency: string;
  productSubtotal?: string;
  discountAmount?: string;
  shippingFee?: string;
  commissionRate?: string;
  commissionAmount?: string;
  vendorPayout?: string;
  total?: string;
  shipment?: Shipment | null;
}

export interface Payment {
  id: string;
  orderId?: string;
  provider?: string;
  status: string;
  amount?: string;
  currency?: string;
  refunds?: Refund[];
}

export interface Refund {
  id: string;
  paymentId?: string;
  status: string;
  amount?: string;
  currency?: string;
}

export interface Order {
  id: string;
  userId?: string;
  status: string;
  currency: string;
  productSubtotal?: string;
  discountTotal?: string;
  shippingTotal?: string;
  total?: string;
  couponCode?: string | null;
  items: OrderItem[];
  vendorOrders?: VendorOrder[];
  payments?: Payment[];
  createdAt: string;
  updatedAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  discountValue: string;
  status?: string;
  maxRedemptions?: number | null;
  perUserLimit?: number | null;
  redemptionCount?: number;
  startsAt?: string | null;
  endsAt?: string | null;
  createdAt?: string;
}

export interface Conversation {
  id: string;
  type: "DIRECT" | "GROUP";
  subject?: string | null;
  createdById: string;
  unreadCount?: number;
  createdAt: string;
  updatedAt?: string;
  counterpartName?: string | null;
  counterpartKind?: "vendor" | "user" | null;
  counterpartId?: string | null;
}

export interface MessagingContact {
  key: string;
  kind: "vendor" | "customer";
  name: string;
  subtitle?: string | null;
  vendorId?: string | null;
  userId?: string | null;
}

export interface StorageFile {
  path: string;
  name: string;
  size: number;
  mimetype: string | null;
  updatedAt: string | null;
}

export interface Message {
  id: string;
  conversationId: string;
  senderUserId: string;
  senderVendorId?: string | null;
  body?: string | null;
  attachments?: unknown;
  createdAt: string;
}

export interface PaginatedMessages {
  messages: Message[];
  nextCursor: string | null;
}

export interface Participant {
  userId: string;
  vendorId?: string | null;
  role?: string;
  [key: string]: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string | null;
  data?: unknown;
  readAt: string | null;
  createdAt: string;
}

export interface RfqQuote {
  id: string;
  requestId?: string;
  vendorId: string;
  price: string;
  message?: string | null;
  status?: string;
  createdAt?: string;
}

export interface RfqRequest {
  id: string;
  subject: string;
  description?: string | null;
  status?: string;
  requesterId?: string;
  quotes?: RfqQuote[];
  createdAt: string;
  updatedAt?: string;
}

export interface Review {
  id: string;
  orderItemId?: string;
  userId?: string;
  rating: number;
  comment?: string | null;
  createdAt?: string;
}

export interface Attribute {
  id: string;
  name: string;
  [key: string]: unknown;
}

export interface LoginResponse {
  user: PublicUser;
  accessToken: string;
  csrfToken?: string;
  refreshToken?: string;
  expiresIn: number;
}

export interface RefreshResponse {
  accessToken: string;
  csrfToken?: string;
  refreshToken?: string;
  expiresIn: number;
}
