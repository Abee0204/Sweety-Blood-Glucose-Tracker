import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "./auth.store";

export function AuthLoading() {
  return (
    <main className="auth-status" role="status" aria-live="polite">
      <span className="loading-indicator" aria-hidden="true" />
      <p>Checking your session…</p>
    </main>
  );
}

export default function ProtectedRoute() {
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const initializationError = useAuthStore((state) => state.initializationError);

  if (!isInitialized) {
    return <AuthLoading />;
  }

  if (initializationError) {
    return (
      <main className="auth-status" role="alert">
        <p>{initializationError}</p>
        <p>Please refresh the page after checking your connection.</p>
      </main>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
