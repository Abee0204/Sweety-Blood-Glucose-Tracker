import { useEffect, type PropsWithChildren } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import LoginPage from "./features/auth/LoginPage";
import ProtectedRoute, { AuthLoading } from "./features/auth/ProtectedRoute";
import SignupPage from "./features/auth/SignupPage";
import { useAuthStore } from "./features/auth/auth.store";

function PublicOnly({ children }: PropsWithChildren) {
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return <AuthLoading />;
  }
  return isAuthenticated ? <Navigate to="/" replace /> : children;
}

function DashboardPlaceholder() {
  const user = useAuthStore((state) => state.user);

  return (
    <main className="dashboard-placeholder">
      <p className="eyebrow">SWEETY · GLUCOSE TRACKER</p>
      <h1>Your dashboard</h1>
      <p>Welcome{user?.name ? `, ${user.name}` : ""}. Your readings workspace will appear here.</p>
    </main>
  );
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
        <Route path="/" element={<DashboardPlaceholder />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App
