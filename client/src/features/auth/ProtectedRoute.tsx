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
  const isLoading = useAuthStore((state) => state.isLoading);
  const initializationError = useAuthStore((state) => state.initializationError);
  const retryAuthInitialization = useAuthStore((state) => state.retryAuthInitialization);

  if (!isInitialized) {
    return <AuthLoading />;
  }

  if (initializationError) {
    return (
      <main className="auth-status" role="alert">
        <p>{initializationError}</p>
        <p>Check your connection and try again.</p>
        <button
          className="primary-button auth-retry-button"
          type="button"
          onClick={() => { void retryAuthInitialization(); }}
          disabled={isLoading}
        >
          {isLoading ? "Checking session…" : "Try again"}
        </button>
      </main>
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
