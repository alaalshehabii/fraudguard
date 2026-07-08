/**
 * App · root component with role-based routing.
 * Navigation is kept deliberately lean: a handful of pages, several of which
 * host tabs (Transactions, Detection, Settings) so the sidebar stays simple.
 */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import ProtectedRoute   from './components/common/ProtectedRoute';
import DashboardLayout  from './components/layout/DashboardLayout';

// Public
import Login        from './pages/Login/Login';
import NotFound     from './pages/NotFound/NotFound';
import Unauthorized from './pages/Unauthorized/Unauthorized';

// Dashboards
import AnalystDashboard from './pages/Analyst/AnalystDashboard';
import AdminConsole     from './pages/Admin/AdminConsole';

// Core pages / hubs
import TransactionsHub   from './pages/shared/TransactionsHub';
import TransactionDetails from './pages/Analyst/TransactionDetails';
import CustomersPage     from './pages/shared/CustomersPage';
import Customer360Page   from './pages/shared/Customer360Page';
import SettingsPage      from './pages/shared/SettingsPage';

import './App.css';

export default function App() {
  return (
    <ThemeProvider>
      <DataProvider>
      <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* ── Public ── */}
          <Route path="/login"        element={<Login />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/"             element={<Navigate to="/login" replace />} />

          {/* ── Analyst (also accessible to admin) ── */}
          <Route
            element={<ProtectedRoute allowedRoles={['analyst','admin']}><DashboardLayout /></ProtectedRoute>}
          >
            <Route path="/analyst/dashboard"        element={<AnalystDashboard />} />
            <Route path="/analyst/transactions"     element={<TransactionsHub />} />
            <Route path="/analyst/transactions/:id" element={<TransactionDetails />} />
            <Route path="/analyst/customers"        element={<CustomersPage />} />
            <Route path="/analyst/customers/:id"    element={<Customer360Page />} />
            <Route path="/analyst/settings"         element={<SettingsPage />} />
          </Route>

          {/* ── Admin (single console page) ── */}
          <Route
            element={<ProtectedRoute allowedRoles={['admin']}><DashboardLayout /></ProtectedRoute>}
          >
            <Route path="/admin"          element={<AdminConsole />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>

          {/* ── 404 ── */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      </AuthProvider>
      </DataProvider>
    </ThemeProvider>
  );
}
