import { useNavigate } from "react-router-dom";
import { AuthLoading } from "../auth/ProtectedRoute";
import { useAuthStore } from "../auth/auth.store";

export default function NotFoundPage() {
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const navigate = useNavigate();

  if (!isInitialized) {
    return <AuthLoading />;
  }

  const destination = isAuthenticated ? "/" : "/login";

  return (
    <main className="error-page" aria-labelledby="not-found-title">
      <section className="error-page-card">
        <span className="error-page-mark" aria-hidden="true">S</span>
        <p className="eyebrow">SWEETY · GLUCOSE TRACKER</p>
        <p className="error-page-code" aria-hidden="true">404</p>
        <h1 id="not-found-title">We couldn’t find that page</h1>
        <p className="error-page-copy">
          The page may have moved, or the address may be incorrect.
        </p>
        <button
          className="primary-button error-page-action"
          type="button"
          onClick={() => navigate(destination, { replace: true })}
        >
          {isAuthenticated ? "Return to dashboard" : "Continue to sign in"}
        </button>
      </section>
    </main>
  );
}
