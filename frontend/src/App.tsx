import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginPage } from "@/pages/auth/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { EmployeesListPage } from "@/pages/employees/EmployeesListPage";
import { EmployeeFormPage } from "@/pages/employees/EmployeeFormPage";
import { EmployeeOrgTreePage } from "@/pages/employees/EmployeeOrgTreePage";
import { BranchesListPage } from "@/pages/branches/BranchesListPage";
import { PositionsListPage } from "@/pages/positions/PositionsListPage";
import { ItemsListPage } from "./pages/items/ItemsListPage";
import { VendorsListPage } from "./pages/vendors/VendorsListPage";
import { PurchaseOrdersListPage } from "@/pages/purchase-orders/PurchaseOrdersListPage";
import { PurchaseOrderFormPage } from "@/pages/purchase-orders/PurchaseOrderFormPage";
import { PurchaseOrderDetailPage } from "@/pages/purchase-orders/PurchaseOrderDetailPage";
import { UsersListPage } from "./pages/users/UsersListPage";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster richColors position="top-right" />
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<DashboardPage />} />

          <Route
            path="/employees"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd", "admin_cabang"]}>
                <EmployeesListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employees/new"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd"]}>
                <EmployeeFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employees/:id/edit"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd"]}>
                <EmployeeFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employees/:id/org-tree"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd", "admin_cabang"]}>
                <EmployeeOrgTreePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/branches"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd"]}>
                <BranchesListPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/positions"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd"]}>
                <PositionsListPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/items"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd"]}>
                <ItemsListPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/vendors"
            element={
              <ProtectedRoute roles={["superadmin", "admin_hrd"]}>
                <VendorsListPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/users"
            element={
              <ProtectedRoute roles={["superadmin"]}>
                <UsersListPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/purchase-orders"
            element={
              <ProtectedRoute
                roles={["superadmin", "admin_cabang", "admin_purchasing", "staff_purchasing"]}
              >
                <PurchaseOrdersListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchase-orders/new"
            element={
              <ProtectedRoute roles={["superadmin", "admin_cabang"]}>
                <PurchaseOrderFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/purchase-orders/:id"
            element={
              <ProtectedRoute
                roles={["superadmin", "admin_cabang", "admin_purchasing", "staff_purchasing"]}
              >
                <PurchaseOrderDetailPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
