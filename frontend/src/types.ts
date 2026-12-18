export type Auth = {
  token: string;
  expiresAt: string;
  email: string;
  name: string;
};
export type MyStore = {
  id: number;
  name: string;
  role: string;
  permissions: string[];
  description?: string | null;
  city?: string | null;
  memberCount?: number;
  createdAt?: string | null;
};
export type StoreInfo = {
  id: number;
  name: string;
  createdAt: string;
  memberCount: number;
  lowStockThreshold: number;
};
export type MyInvite = {
  id: number;
  storeId: number;
  storeName: string;
  role: string;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
};
export type Paged<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};

export type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  stockQuantity: number;
};

export type SaleStatus = "Pending" | "Paid" | "Cancelled";
export type SaleItem = {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};
export type Sale = {
  id: number;
  totalPrice: number;
  adjustment: number;
  paymentMethod: string;
  status: SaleStatus;
  createdAt: string;
  updatedAt: string;
  userId: number;
  userName: string;
  items: SaleItem[];
};
export type PaymentMethod = { value: string; label: string };

export type Member = {
  userId: number;
  name: string;
  email: string;
  roleId: number;
  role: string;
  joinedAt: string;
};
export type Invite = {
  id: number;
  email: string;
  roleId: number;
  role: string;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
  status: string;
};
export type Role = {
  id: number;
  name: string;
  isSystem: boolean;
  permissions: string[];
  memberCount: number;
};
export type Permission = { name: string; description: string };
