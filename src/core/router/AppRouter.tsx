import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/core/auth/AuthContext';
import { ProtectedRoute } from '@/core/router/ProtectedRoute';
import { RoleRoute } from '@/core/router/RoleRoute';
import { AccountsPage } from '@/modules/accounts/presentation/AccountsPage';
import { DepositsHistoryPage } from '@/modules/accounts/presentation/DepositsHistoryPage';
import { AdminAccountsPage } from '@/modules/admin/presentation/AdminAccountsPage';
import { AdminClientsPage } from '@/modules/admin/presentation/AdminClientsPage';
import { AdminDashboardPage } from '@/modules/admin/presentation/AdminDashboardPage';
import { AdminProductsPage } from '@/modules/admin/presentation/AdminProductsPage';
import { AdminTransactionsPage } from '@/modules/admin/presentation/AdminTransactionsPage';
import { AdminUsersPage } from '@/modules/admin/presentation/AdminUsersPage';
import { ForgotPasswordPage } from '@/modules/auth/presentation/ForgotPasswordPage';
import { LoginPage } from '@/modules/auth/presentation/LoginPage';
import { ReactivateAccountPage } from '@/modules/auth/presentation/ReactivateAccountPage';
import { RegisterPage } from '@/modules/auth/presentation/RegisterPage';
import { CatalogPage } from '@/modules/catalog/presentation/CatalogPage';
import { DashboardPage } from '@/modules/dashboard/presentation/DashboardPage';
import { HistoryPage } from '@/modules/history/presentation/HistoryPage';
import { PaymentCheckoutPage } from '@/modules/payments/presentation/PaymentCheckoutPage';
import { ProfilePage } from '@/modules/profile/presentation/ProfilePage';
import { AppLayout } from '@/shared/components/AppLayout';
import { NotFoundPage } from '@/shared/components/NotFoundPage';

function HomeRedirect() {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
        <Route path="/recuperar-password" element={<ForgotPasswordPage />} />
        <Route path="/reactivar-cuenta" element={<ReactivateAccountPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route element={<RoleRoute allowedRoles={['CLIENTE', 'ADMIN']} />}>
              <Route path="/perfil" element={<ProfilePage />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={['CLIENTE']} />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/cuentas" element={<AccountsPage />} />
              <Route path="/depositos" element={<DepositsHistoryPage />} />
              <Route path="/catalogo" element={<CatalogPage />} />
              <Route path="/pagar" element={<PaymentCheckoutPage />} />
              <Route path="/historial" element={<HistoryPage />} />
            </Route>

            <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/productos" element={<AdminProductsPage />} />
              <Route path="/admin/usuarios" element={<AdminUsersPage />} />
              <Route path="/admin/clientes" element={<AdminClientsPage />} />
              <Route path="/admin/cuentas" element={<AdminAccountsPage />} />
              <Route path="/admin/transacciones" element={<AdminTransactionsPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
