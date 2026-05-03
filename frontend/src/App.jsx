import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { SnackbarProvider } from 'notistack';
import { appTheme } from './theme';
import { store } from './app/store';
import { fetchOrders, upsertOrder, removeOrder } from './features/ordersSlice';
import { connectSocket, disconnectSocket } from './socket/socketClient';
import RequireAuth from './components/RequireAuth';
import RequireRole from './components/RequireRole';
import AppShell from './components/AppShell';
import ToastListener from './components/ToastListener';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import PublicHomePage from './pages/PublicHomePage';
import DashboardPage from './pages/DashboardPage';
import CounterPage from './pages/CounterPage';
import KitchenPage from './pages/KitchenPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminProductsPage from './pages/AdminProductsPage';
import AdminOrdersPage from './pages/AdminOrdersPage';
import { ROLES } from './utils/constants';

function SocketBridge() {
  const token = useSelector((s) => s.auth.token);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }
    dispatch(fetchOrders({}));
    connectSocket(store, { upsertOrder, removeOrder });
    return () => disconnectSocket();
  }, [token, dispatch]);

  return null;
}

export default function App() {
  return (
    <ThemeProvider theme={appTheme}>
      <SnackbarProvider maxSnack={6} anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <CssBaseline />
        <ToastListener />
        <SocketBridge />
        <Routes>
          <Route path="/home" element={<PublicHomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth><AppShell /></RequireAuth>}>
            <Route index element={<HomePage />} />
            <Route path="dashboard" element={<RequireRole roles={[ROLES.SUPER_ADMIN]}><DashboardPage /></RequireRole>} />
            <Route
              path="counter"
              element={
                <RequireRole roles={[ROLES.SUPER_ADMIN, ROLES.COUNTER_ADMIN]}>
                  <CounterPage />
                </RequireRole>
              }
            />
            <Route
              path="kitchen"
              element={
                <RequireRole roles={[ROLES.SUPER_ADMIN, ROLES.KITCHEN_ADMIN]}>
                  <KitchenPage />
                </RequireRole>
              }
            />
            <Route path="admin/users" element={<RequireRole roles={[ROLES.SUPER_ADMIN]}><AdminUsersPage /></RequireRole>} />
            <Route path="admin/products" element={<RequireRole roles={[ROLES.SUPER_ADMIN]}><AdminProductsPage /></RequireRole>} />
            <Route path="admin/orders" element={<RequireRole roles={[ROLES.SUPER_ADMIN]}><AdminOrdersPage /></RequireRole>} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </SnackbarProvider>
    </ThemeProvider>
  );
}
