// Centralized canonical routes for features to ensure consistency across CTAs
export const ROUTES = {
  root: "/",
  signin: "/signin",
  signup: "/signup",
  dashboard: "/dashboard",

  // Core
  account: "/dashboard/account",
  products: "/dashboard/products",
  orders: "/dashboard/orders",
  inventory: "/dashboard/inventory",
  analytics: "/dashboard/analytics",
  advancedAnalytics: "/dashboard/advanced-analytics",
  ownerAnalytics: "/dashboard/owner-analytics",

  // Sales
  salesNew: "/sales/new",
  salesDocuments: "/dashboard/sales-documents",

  // Staff
  staff: "/dashboard/staff",
  staffAttendance: "/dashboard/staff/attendance",
  staffCommission: "/dashboard/staff/commission",
  staffLeaderboard: "/dashboard/staff/leaderboard",
  staffPerformance: "/dashboard/staff/performance",
  staffSupport: "/dashboard/staff/support",
  staffApprovals: "/dashboard/staff/approvals",
  salesExecutiveDashboard: "/dashboard/staff/sales-executive",
  hrStaffDashboard: "/dashboard/staff/hr-staff",
  inventoryManagerDashboard: "/dashboard/staff/inventory-manager",
  productionStaffDashboard: "/dashboard/staff/production-staff",
  accountantDashboard: "/dashboard/staff/accountant",
  deliveryStaffDashboard: "/dashboard/staff/delivery-staff",
  salesExecutiveDashboardShopOwner: "/dashboard/staff/sales-executive-shop-owner",
  salesExecutiveDashboardManufacturer: "/dashboard/staff/sales-executive-manufacturer",
  hrStaffDashboardShopOwner: "/dashboard/staff/hr-staff-shop-owner",
  hrStaffDashboardManufacturer: "/dashboard/staff/hr-staff-manufacturer",
  inventoryManagerDashboardShopOwner: "/dashboard/staff/inventory-manager-shop-owner",
  inventoryManagerDashboardManufacturer: "/dashboard/staff/inventory-manager-manufacturer",
  productionStaffDashboardShopOwner: "/dashboard/staff/production-staff-shop-owner",
  productionStaffDashboardManufacturer: "/dashboard/staff/production-staff-manufacturer",

  // Tasks & Communication
  tasks: "/dashboard/tasks",
    tasksAssignment: "/dashboard/tasks/assignment",
  chat: "/dashboard/chat",
  whatsapp: "/dashboard/whatsapp",
  paymentReminders: "/dashboard/payment-reminders",
  inventoryBatches: "/dashboard/inventory-batches",

  // Manufacturer
  manufacturerRecipe: "/dashboard/manufacturer/recipe",
  manufacturerProduction: "/dashboard/manufacturer/production",
  manufacturerFinished: "/dashboard/manufacturer/finished-product-inventory",
  manufacturerRaw: "/dashboard/manufacturer/raw-material-inventory",

  // CRM & Documents
  crm: "/dashboard/crm",
  documentVault: "/dashboard/document-vault",

  // Upgrade
  upgrade: "/upgrade-to-premium",
} as const;

export type RouteKey = keyof typeof ROUTES;
