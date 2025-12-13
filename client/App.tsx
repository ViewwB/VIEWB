import "./global.css"
import "@/lib/resize-observer-polyfill"

import { Toaster } from "@/components/ui/toaster"
import { createRoot } from "react-dom/client"
import { Toaster as Sonner } from "@/components/ui/sonner"
import { ToastContainer } from "@/components/Toast"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import React, { useEffect, lazy, Suspense } from "react"
import Index from "./pages/Index"
import Signup from "./pages/Signup"
import Signin from "./pages/Signin"
import OwnerSignin from "./pages/OwnerSignin"
import Dashboard from "./pages/Dashboard"
import AdvancedAnalytics from "./pages/dashboard/AdvancedAnalytics"
import AIAssistant from "./pages/dashboard/AIAssistant"
import Settings from "./pages/dashboard/Settings"
import ProtectedRoute from "./components/ProtectedRoute"
import { ThemeProvider } from "next-themes"
import ErrorBoundary from "./components/ErrorBoundary"
import RouteBoundary from "./components/RouteBoundary"
import Account from "./pages/dashboard/Account"
import BranchManagement from "./pages/dashboard/BranchManagement"
import StaffRequests from "./pages/StaffRequests"
import ImportBatchDetail from "./pages/dashboard/ImportBatchDetail"
import FloatingBackButton from "./components/FloatingBackButton"
import { ROUTES } from '@/lib/routes';

// Code-split heavy routes
const AnalyticsSystem = lazy(() => import("./pages/dashboard/AnalyticsSystem"))
const StaffCommissionManagement = lazy(() => import("./pages/staff/CommissionManagement"))
const Inventory = lazy(() => import("./pages/dashboard/InventoryEnhanced"))
// Business-specific components
import CustomerDatabase from "./pages/business/retailer/CustomerDatabase"
import Services from "./pages/business/retailer/Services"
import FinishedProductInventory from "./pages/business/manufacturer/FinishedProductInventory"
import RawMaterialInventory from "./pages/business/manufacturer/RawMaterialInventory"
// Manufacturer components
import RecipePage from "./pages/business/manufacturer/Recipe"
import ProductionPage from "./pages/business/manufacturer/Production"
import ProductionLogs from "./pages/business/manufacturer/ProductionLogs"
import AttendanceManagement from "./pages/staff/AttendanceManagement"
import PerformanceTracking from "./pages/staff/PerformanceTracking"
import StaffLeaderboard from "./pages/staff/StaffLeaderboard"
import StaffAttendance from "./pages/staff/StaffAttendance"
import SupportTickets from "./pages/staff/SupportTickets"
import SalesExecutiveDashboard from "./pages/staff/SalesExecutiveDashboard"
import HRStaffDashboard from "./pages/staff/HRStaffDashboard"
import InventoryManagerDashboard from "./pages/staff/InventoryManagerDashboard"
import ProductionStaffDashboard from "./pages/staff/ProductionStaffDashboard"
import AccountantDashboard from "./pages/staff/AccountantDashboard"
import DeliveryStaffDashboard from "./pages/staff/DeliveryStaffDashboard"
import SalesExecutiveDashboardShopOwner from "./pages/staff/SalesExecutiveDashboardShopOwner"
import SalesExecutiveDashboardManufacturer from "./pages/staff/SalesExecutiveDashboardManufacturer"
import HRStaffDashboardShopOwner from "./pages/staff/HRStaffDashboardShopOwner"
import HRStaffDashboardManufacturer from "./pages/staff/HRStaffDashboardManufacturer"
import InventoryManagerDashboardShopOwner from "./pages/staff/InventoryManagerDashboardShopOwner"
import InventoryManagerDashboardManufacturer from "./pages/staff/InventoryManagerDashboardManufacturer"
import ProductionStaffDashboardShopOwner from "./pages/staff/ProductionStaffDashboardShopOwner"
import ProductionStaffDashboardManufacturer from "./pages/staff/ProductionStaffDashboardManufacturer"
import InternalChat from "./pages/InternalChat"
import TaskAssignment from "./pages/TaskAssignment"
import WhatsAppDashboard from "./pages/dashboard/WhatsAppDashboard"
import PaymentReminders from "./pages/dashboard/PaymentReminders"
import InventoryBatches from "./pages/dashboard/InventoryBatches"
import NewSale from "./pages/sales/NewSale"
import SalesDocuments from "./pages/dashboard/SalesDocuments"
import InvoicePreview from "./pages/dashboard/InvoicePreview"
import ProductManagement from "./pages/dashboard/ProductManagement"
import OrderManagement from "./pages/dashboard/OrderManagement"
import StaffManagementSystem from "./pages/dashboard/StaffManagementSystem"
import StaffApprovals from "./pages/dashboard/StaffApprovals"
import NotFound from "./pages/NotFound"
// New feature components
import CRM from "./pages/dashboard/CRM"
import DocumentVault from "./pages/dashboard/DocumentVault"
import OwnerAnalytics from "./pages/dashboard/OwnerAnalytics"
import PerformanceReports from "./pages/dashboard/PerformanceReports"
import UpgradeToPremium from "./pages/UpgradeToPremium"

const queryClient = new QueryClient()

const App = () => {
  useEffect(() => {
    const handleRejection = (event: PromiseRejectionEvent) => {
      // Prevent unhandled rejections from crashing UI
      console.error("Unhandled promise rejection:", event.reason)
    }
    window.addEventListener("unhandledrejection", handleRejection)
    return () => window.removeEventListener("unhandledrejection", handleRejection)
  }, [])

  return (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ErrorBoundary>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={<div className="p-4">Loading...</div>}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/signin" element={<Signin />} />
            <Route path="/owner-signin" element={<OwnerSignin />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <RouteBoundary>
                    <Dashboard />
                  </RouteBoundary>
                </ProtectedRoute>
              }
            />

            {/* Placeholder routes for future features */}
            <Route
              path="/demo"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/features"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/pricing"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/integrations"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/about"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/contact"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/support"
              element={<Navigate to="/" replace />}
            />
            <Route
              path="/privacy"
              element={<Navigate to="/" replace />}
            />

            {/* Dashboard sub-routes */}
            <Route path="/dashboard/account" element={<Account />} />
            <Route
              path="/dashboard/analytics"
              element={
                <ProtectedRoute requiredPermission="view_basic_analytics">
                  <RouteBoundary>
                    <AnalyticsSystem />
                  </RouteBoundary>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/advanced-analytics"
              element={
                <ProtectedRoute ownerOnly={true}>
                  <AdvancedAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/products"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <ProductManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/orders"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <OrderManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/users" element={<Navigate to={ROUTES.staff} replace />}
            />
            <Route
              path="/dashboard/financials" element={<Navigate to={ROUTES.analytics} replace />}
            />
            <Route
              path="/dashboard/tasks"
              element={
                <ProtectedRoute requiredPermission="taskAndTodoManager">
                  <TaskAssignment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/hr" element={<Navigate to={ROUTES.staffAttendance} replace />}
            />
            <Route
              path="/dashboard/assets" element={<Navigate to={ROUTES.dashboard} replace />}
            />
            <Route
              path="/dashboard/ai"
              element={
                <ProtectedRoute requiredPermission="view_ai_assistant">
                  <AIAssistant />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/qr-scanner" element={<Navigate to={ROUTES.dashboard} replace />}
            />
            <Route
              path="/dashboard/asset-tracker" element={<Navigate to={ROUTES.dashboard} replace />}
            />
            <Route
              path="/dashboard/performance"
              element={
                <ProtectedRoute requiredPermission="performanceDashboard">
                  <PerformanceTracking />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/todo" element={<Navigate to={ROUTES.tasks} replace />}
            />
            <Route
              path="/dashboard/chat"
              element={
                <ProtectedRoute requiredPermission="internalTeamChat">
                  <InternalChat />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/attendance"
              element={
                <ProtectedRoute requiredPermission="leaveAndAttendance">
                  <AttendanceManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/activity-logs" element={<Navigate to={ROUTES.dashboard} replace />}
            />
            <Route
              path="/dashboard/branches"
              element={
                <ProtectedRoute ownerOnly={true}>
                  <BranchManagement />
                </ProtectedRoute>
              }
            />
            <Route path="/dashboard/settings" element={<Settings />} />
            <Route
              path="/dashboard/export" element={<Navigate to={ROUTES.dashboard} replace />}
            />
            <Route
              path="/dashboard/import" element={<Navigate to={ROUTES.dashboard} replace />}
            />

            {/* Staff Management Routes */}
            <Route
              path="/dashboard/staff"
              element={
                <ProtectedRoute requiredPermission="manage_team">
                  <StaffManagementSystem />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/attendance"
              element={
                <ProtectedRoute requiredPermission="hrAndStaffAttendance">
                  <StaffAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/requests"
              element={
                <ProtectedRoute ownerOnly={true}>
                  <StaffRequests />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/approvals"
              element={
                <ProtectedRoute ownerOnly={true}>
                  <StaffApprovals />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/commission"
              element={
                <ProtectedRoute requiredPermission="financialReports">
                  <RouteBoundary>
                    <StaffCommissionManagement />
                  </RouteBoundary>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/leaderboard"
              element={
                <ProtectedRoute requiredPermission="performanceDashboard">
                  <StaffLeaderboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/support"
              element={
                <ProtectedRoute>
                  <SupportTickets />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/sales-executive"
              element={
                <ProtectedRoute>
                  <SalesExecutiveDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/hr-staff"
              element={
                <ProtectedRoute>
                  <HRStaffDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/inventory-manager"
              element={
                <ProtectedRoute>
                  <InventoryManagerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/production-staff"
              element={
                <ProtectedRoute>
                  <ProductionStaffDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/accountant"
              element={
                <ProtectedRoute>
                  <AccountantDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/delivery-staff"
              element={
                <ProtectedRoute>
                  <DeliveryStaffDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/sales-executive-shop-owner"
              element={
                <ProtectedRoute>
                  <SalesExecutiveDashboardShopOwner />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/sales-executive-manufacturer"
              element={
                <ProtectedRoute>
                  <SalesExecutiveDashboardManufacturer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/hr-staff-shop-owner"
              element={
                <ProtectedRoute>
                  <HRStaffDashboardShopOwner />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/hr-staff-manufacturer"
              element={
                <ProtectedRoute>
                  <HRStaffDashboardManufacturer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/inventory-manager-shop-owner"
              element={
                <ProtectedRoute>
                  <InventoryManagerDashboardShopOwner />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/inventory-manager-manufacturer"
              element={
                <ProtectedRoute>
                  <InventoryManagerDashboardManufacturer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/production-staff-shop-owner"
              element={
                <ProtectedRoute>
                  <ProductionStaffDashboardShopOwner />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/production-staff-manufacturer"
              element={
                <ProtectedRoute>
                  <ProductionStaffDashboardManufacturer />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/tasks/assignment"
              element={
                <ProtectedRoute requiredPermission="assignTasksOrRoutes">
                  <TaskAssignment />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/whatsapp"
              element={
                <ProtectedRoute requiredPermission="manage_settings">
                  <WhatsAppDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/payment-reminders"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <PaymentReminders />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/inventory-batches"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <InventoryBatches />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/inventory"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <RouteBoundary>
                    <Inventory />
                  </RouteBoundary>
                </ProtectedRoute>
              }
            />
            <Route
              path="/sales/new"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <NewSale />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/sales-documents"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <SalesDocuments />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/sales-documents/invoice/:invoiceId"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <InvoicePreview />
                </ProtectedRoute>
              }
            />
            <Route
              path="/imports/:batchId"
              element={
                <ProtectedRoute>
                  <ImportBatchDetail />
                </ProtectedRoute>
              }
            />

            {/* New Enhanced Features */}
            <Route
              path="/dashboard/crm"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <CRM />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/document-vault"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <DocumentVault />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/owner-analytics"
              element={
                <ProtectedRoute ownerOnly={true}>
                  <OwnerAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/staff/performance"
              element={
                <ProtectedRoute requiredPermission="performanceDashboard">
                  <PerformanceReports />
                </ProtectedRoute>
              }
            />

            {/* Business-specific module routes */}
            {/* Retailer specific routes */}
            <Route
              path="/dashboard/retailer/customers"
              element={
                <ProtectedRoute requiredPermission="viewAddEditOrders">
                  <CustomerDatabase />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/retailer/services"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <Services />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/retailer/inventory"
              element={<Navigate to="/dashboard/inventory" replace />}
            />
            <Route
              path="/dashboard/retailer/offers"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/retailer/expenses"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/retailer/sales-analytics"
              element={<Navigate to="/dashboard/analytics" replace />}
            />
            <Route
              path="/dashboard/retailer/gst-reports"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/retailer/catalog-sharing"
              element={<Navigate to="/dashboard/sales-documents" replace />}
            />
            <Route
              path="/dashboard/retailer/inventory-sync"
              element={<Navigate to="/dashboard" replace />}
            />

            {/* Manufacturer specific routes */}
            <Route
              path="/dashboard/manufacturer/recipe"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <RecipePage />
                </ProtectedRoute>
              }
            />
            <Route path="/dashboard/manufacturer/finished-product-inventory" element={<FinishedProductInventory />} />
            <Route path="/dashboard/manufacturer/raw-material-inventory" element={<RawMaterialInventory />} />
            <Route
              path="/dashboard/manufacturer/production"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <ProductionPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/manufacturer/production-logs"
              element={
                <ProtectedRoute requiredPermission="addEditDeleteProducts">
                  <ProductionLogs />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/manufacturer/production-planning"
              element={<Navigate to="/dashboard/manufacturer/production" replace />}
            />
            <Route
              path="/dashboard/manufacturer/waste-tracking"
              element={<Navigate to="/dashboard/manufacturer/production-logs" replace />}
            />
            <Route
              path="/dashboard/manufacturer/cost-per-unit"
              element={<Navigate to="/dashboard/manufacturer/production" replace />}
            />
            <Route
              path="/dashboard/manufacturer/dispatch"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/manufacturer/purchase-orders"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/manufacturer/staff-productivity"
              element={<Navigate to="/dashboard/staff/performance" replace />}
            />
            <Route
              path="/dashboard/manufacturer/vendor-management"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/manufacturer/sales-commission"
              element={
                <ProtectedRoute requiredPermission="financialReports">
                  <RouteBoundary>
                    <StaffCommissionManagement />
                  </RouteBoundary>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/manufacturer/multi-branch-sync"
              element={<Navigate to="/dashboard" replace />}
            />

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}

            <Route
              path="/upgrade-to-premium"
              element={
                <ProtectedRoute>
                  <UpgradeToPremium />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          <FloatingBackButton />
        </BrowserRouter>
        <ToastContainer />
      </ErrorBoundary>
    </ThemeProvider>
  </QueryClientProvider>
  )
}

{
  const container = document.getElementById("root")!
  const w = window as any
  const root = w.__insygth_root ?? createRoot(container)
  root.render(<App />)
  w.__insygth_root = root
}
