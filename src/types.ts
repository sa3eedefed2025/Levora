export interface MenuProductSize {
  id: string;
  name: string;
  price: number;
}

export interface MenuProduct {
  id: string;
  name: string;
  nameEn?: string;
  nameAr?: string;
  description: string;
  descriptionEn?: string;
  descriptionAr?: string;
  image: string;
  basePrice: number;
  sizes: MenuProductSize[];
  isAvailable?: boolean;
  hideIfSoldOut?: boolean;
  rating?: number;
  reviewsCount?: number;
}

export interface MenuCategory {
  id: string;
  name: string;
  nameEn?: string;
  nameAr?: string;
  image?: string;
  products: MenuProduct[];
  isActive?: boolean;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  image: string;
  active: boolean;
  showText?: boolean;
  type?: 'offer' | 'ad';
}

export interface MenuTheme {
  id?: string;
  primary: string;
  background: string;
  textColor: string;
  cardBackground: string;
  accentColor: string;
  mutedText?: string;
  borderColor?: string;
  buttonColor?: string;
  
  // General
  darkMode: boolean;
  language: 'ar' | 'en';
  currency: string;
  density: 'compact' | 'comfortable';
  
  // Cover
  coverImage?: string;
  coverOverlayEnabled?: boolean;
  coverOverlayColor?: string;
  coverHeight: 'small' | 'medium' | 'large';
  
  // Typography
  fontFamily: string;
  titleSize: number;
  descriptionSize: number;
  priceSize: number;
  fontWeight: string;
  
  // Buttons
  borderRadius: number;
  buttonStyle: 'solid' | 'outline' | 'ghost';
  buttonSize: 'small' | 'medium' | 'large';
  
  // Categories
  categoryShape: 'pills' | 'tabs';
  categoryActiveColor?: string;
  categoryScrollBehavior: 'snap' | 'free';
  showCategoryIcons: boolean;
  
  // Product Cards
  cardStyle: 'flat' | 'elevated' | 'minimal';
  imagePosition: 'left' | 'right' | 'top';
  imageSize: 'small' | 'medium' | 'large';
  showRating: boolean;
  showDescription: boolean;
  showSizes: boolean;
  cardSpacing: number;
  
  // Advanced
  showImages: boolean;
  compactMode: boolean; // Retained for backwards compatibility if needed
  enableCart: boolean;
  enableWhatsApp: boolean;
  shadows: boolean;
  animationsEnabled: boolean;
  stickyOrderBar: boolean;
  enableOffersSlider: boolean;
  showRestaurantName?: boolean;
  logo?: string;
  whatsappNumber?: string;
  orderBarBackground?: string;
  orderBarText?: string;
  pdfUrl?: string;
  displayMode?: 'menu' | 'pdf';
}

export type UserRole = 'super_admin' | 'manager' | 'staff' | 'admin' | 'owner';
export type SubPlan = 'Standard';
export type RestoStatus = 'Active' | 'Expired' | 'Suspended';
export type OrderStatus = 'pending' | 'preparing' | 'delivered' | 'cancelled';
export type ProductStatus = 'available' | 'sold_out';

export interface Restaurant {
  id: string;
  name: string;
  slug: string;
  logo?: string;
  ownerId: string;
  plan: SubPlan;
  status: RestoStatus;
  theme?: Partial<MenuTheme>;
  settings: {
    primaryColor: string;
    darkMode: boolean;
    currency: string;
    language: 'en' | 'ar';
    whatsapp?: string;
    address?: string;
  };
  createdAt: any;
  updatedAt: any;
}

export interface UserProfile {
  uid: string;
  email: string;
  name: string;
  role: UserRole;
  restaurantId?: string;
  isDemo?: boolean;
  expiresAt?: string;
}

export interface Category {
  id: string;
  restaurantId: string;
  nameEn: string;
  nameAr: string;
  image?: string;
  order: number;
  isActive: boolean;
  isDeleted?: boolean;
}

export interface ProductVariant {
  id: string;
  nameEn: string;
  nameAr: string;
  price: number;
  isAvailable?: boolean;
}

export interface Product {
  id: string;
  restaurantId: string;
  categoryId: string;
  name?: string;
  nameEn: string;
  nameAr: string;
  description?: string;
  descriptionEn?: string;
  descriptionAr?: string;
  price: number;
  image?: string;
  status: ProductStatus;
  isAvailable?: boolean;
  isDeleted?: boolean;
  hideIfSoldOut?: boolean;
  isManaged?: boolean; // Template synced
  lastSync?: any;
  variants?: ProductVariant[];
  views: number;
  salesCount: number;
}

export interface Order {
  id: string;
  restaurantId: string;
  items: Array<{
    productId: string;
    quantity: number;
    price: number;
    name: string;
  }>;
  total: number;
  status: OrderStatus;
  customerName?: string;
  tableNumber?: string;
  createdAt: any;
}

export interface LatenessEntry {
  id: string;
  date: string;
  hours: number;
  minutes: number;
}

export interface AbsenceEntry {
  id: string;
  date: string;
  days: number;
  reason?: string;
}

export interface DeductionEntry {
  id: string;
  date: string;
  amount: number;
  reason?: string;
}

export interface LoanEntry {
  id: string;
  date: string;
  amount: number;
  reason?: string;
}

export interface Staff {
  id: string;
  restaurantId: string;
  name: string;
  phone: string;
  role: string;
  status: 'active' | 'suspended';
  username?: string;
  pin?: string;
  branch?: string;
  profileImage?: string;
  absences?: number;
  lateness?: number;
  deductions?: number;
  loans?: number;
  latenessEntries?: LatenessEntry[];
  absencesEntries?: AbsenceEntry[];
  deductionsEntries?: DeductionEntry[];
  loansEntries?: LoanEntry[];
  createdAt: any;
}

export interface WaiterShift {
  id: string;
  restaurantId: string;
  staffId: string;
  staffName: string;
  clockIn: string; // ISO string
  clockOut?: string; // ISO string
  status: 'active' | 'completed';
  durationMinutes?: number;
  ordersCount: number;
  salesTotal: number;
  branch?: string;
}

export interface ActivityLog {
  id: string;
  restaurantId: string;
  userId: string;
  userName: string;
  role: string;
  action: 'order_creation' | 'order_edit' | 'item_cancel' | 'table_transfer' | 'shift_login' | 'shift_logout';
  tableNumber?: string;
  details: string;
  timestamp: string; // ISO string
  branch?: string;
}

export interface TableAssignment {
  id: string;
  restaurantId: string;
  waiterId: string;
  waiterName: string;
  tableIds: string[]; // List of table ID strings assigned
}

export interface Subscription {
  id: string;
  restaurantId: string;
  planId: string;
  plan?: string;
  startDate: any;
  expiryDate: any;
  status: 'active' | 'expired';
}

export interface Payment {
  id: string;
  restaurantId: string;
  amount: number;
  date: any;
  method: 'Vodafone Cash' | 'InstaPay' | 'Stripe';
  status: 'Paid' | 'Pending';
  reference?: string;
}

export interface Plan {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
}

export interface POSTable {
  id: string;
  restaurantId: string;
  number: string;
  status: 'available' | 'occupied';
  activeOrderId?: string;
  type?: 'table' | 'ps' | 'room';
}

export interface POSServiceSession {
  id: string;
  type: 'ps4' | 'ps5' | 'vip_room' | 'standard_room';
  name: string;
  startTime: any;
  endTime?: any;
  pricePerHour: number;
  total?: number;
  status: 'running' | 'completed';
  durationMinutes?: number;
}

export interface POSOrder {
  id: string;
  restaurantId: string;
  tableId?: string; // Optional for delivery
  tableNumber?: string; // Optional for delivery
  status: 'open' | 'completed' | 'cancelled' | 'preparing' | 'on_the_way';
  items: Array<{
    id: string;
    productId: string;
    name: string;
    price: number;
    quantity: number;
    addedAt: any;
    variantId?: string;
  }>;
  sessions: POSServiceSession[];
  total: number;
  isDelivery?: boolean;
  customerInfo?: {
    name: string;
    phone: string;
    address: string;
    secondaryPhone?: string;
    secondaryAddress?: string;
  };
  createdAt: any;
  completedAt?: any;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  expiryDate: any;
  usageLimit: number;
  usageCount: number;
}

export interface PrinterSettings {
  restaurantId: string;
  restaurantName: string;
  address: string;
  phone: string;
  footerMessage: string;
  autoPrint?: boolean;
  logo?: string;
}

export interface Customer {
  id: string;
  restaurantId: string;
  name: string;
  phone: string;
  address: string;
  secondaryPhone?: string;
  secondaryAddress?: string;
  totalOrders?: number;
  lastOrderAt?: any;
  createdAt: any;
}

export interface Unit {
  id: string;
  name: string;
  abbreviation: string;
  baseUnitId?: string; // If null, this is a base unit
  conversionFactor: number; // e.g. 1 KG = 1000 Grams (factor = 1000)
}

export interface Ingredient {
  id: string;
  restaurantId: string;
  name: string;
  image?: string;
  category: string;
  sku: string;
  barcode?: string;
  currentQuantity: number;
  minQuantityAlert: number;
  unitId: string;
  purchasePrice: number;
  status: 'active' | 'inactive';
}

export interface RecipeItem {
  ingredientId: string;
  quantityUsed: number;
  unitId: string;
}

export interface Recipe {
  id: string;
  restaurantId: string;
  productId: string;
  items: RecipeItem[];
}

export interface InventoryTransaction {
  id: string;
  restaurantId: string;
  ingredientId: string;
  type: 'sale' | 'purchase' | 'manual_adjustment';
  quantity: number;
  beforeQuantity: number;
  afterQuantity: number;
  userId: string;
  date: string;
  referenceId?: string; // orderId or purchaseId
}

export interface FinancialTransaction {
  id: string;
  restaurantId: string;
  type: 'revenue' | 'expense';
  amount: number;
  category: string;
  paymentMethod: string;
  supplier?: string;
  source?: string;
  notes?: string;
  date: string;
  createdBy: string;
  branch?: string;
}

export interface ExpenseCategory {
  id: string;
  restaurantId: string;
  name: string;
  color: string;
}

export interface TreasuryTransaction {
  id: string;
  restaurantId: string;
  type: 'cash_in' | 'cash_out';
  amount: number;
  notes?: string;
  date: string;
  createdBy: string;
}

export interface PurchaseEntry {
  id: string;
  restaurantId: string;
  ingredientId: string;
  quantityAdded: number;
  purchasePrice: number;
  supplierName?: string;
  invoiceNumber?: string;
  date: string;
}
