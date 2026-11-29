import { useEffect, type PropsWithChildren } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./features/auth/LoginPage";
import ProtectedRoute, { AuthLoading } from "./features/auth/ProtectedRoute";
import SignupPage from "./features/auth/SignupPage";
import { useAuthStore } from "./features/auth/auth.store";
import DashboardPage from "./features/dashboard/DashboardPage";
import ReadingHistoryPage from "./features/readings/ReadingHistoryPage";
import SettingsPage from "./features/settings/SettingsPage";
import NotFoundPage from "./features/errors/NotFoundPage";

function PublicOnly({ children }: PropsWithChildren) {
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return <AuthLoading />;
  }
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function App() {
  const initializeAuth = useAuthStore((state) => state.initializeAuth);

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  return (
    <Routes>
      <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="/signup" element={<PublicOnly><SignupPage /></PublicOnly>} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/readings" element={<ReadingHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default App
