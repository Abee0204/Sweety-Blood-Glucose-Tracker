import { useRef, useState, type RefObject } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getApiErrorMessage, isUnauthorizedError } from "../lib/api";
import { useAuthStore } from "../features/auth/auth.store";

type SidebarPage = "dashboard" | "readings" | "settings";

interface AppSidebarProps {
  activePage: SidebarPage;
  mobileOpen: boolean;
  onMobileClose: () => void;
  sidebarRef: RefObject<HTMLElement | null>;
}

function NavigationIcon({ kind }: { kind: SidebarPage | "logout" }) {
  const common = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (kind === "dashboard") {
    return <svg {...common}><rect x="3" y="3" width="8" height="8" rx="2" /><rect x="13" y="3" width="8" height="5" rx="2" /><rect x="13" y="10" width="8" height="11" rx="2" /><rect x="3" y="13" width="8" height="8" rx="2" /></svg>;
  }
  if (kind === "readings") {
    return <svg {...common}><path d="M3 12a9 9 0 1 0 2.7-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></svg>;
  }
  if (kind === "settings") {
    return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L5.9 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z" transform="translate(-1 -1)" /></svg>;
  }
  return <svg {...common}><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" /></svg>;
}

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

export default function AppSidebar({ activePage, mobileOpen, onMobileClose, sidebarRef }: AppSidebarProps) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const clearSession = useAuthStore((state) => state.clearSession);
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const logoutInProgress = useRef(false);

  const displayName = user?.name || "Sweety member";

  const handleLogout = async () => {
    if (logoutInProgress.current) return;
    logoutInProgress.current = true;
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error: unknown) {
      if (isUnauthorizedError(error)) {
        clearSession();
        navigate("/login", { replace: true });
        return;
      }
      setLogoutError(getApiErrorMessage(error, "Could not log out. Please try again."));
    } finally {
      logoutInProgress.current = false;
      setIsLoggingOut(false);
    }
  };

  const navigationItems: Array<{ page: SidebarPage; label: string; to: string }> = [
    { page: "dashboard", label: "Dashboard", to: "/" },
    { page: "readings", label: "Reading history", to: "/readings" },
    { page: "settings", label: "Settings", to: "/settings" },
  ];

  return (
    <aside
      ref={sidebarRef}
      id="app-navigation-drawer"
      className={`dashboard-sidebar${mobileOpen ? " mobile-open" : ""}`}
      aria-label="Main navigation"
      role={mobileOpen ? "dialog" : undefined}
      aria-modal={mobileOpen || undefined}
    >
      <button className="mobile-drawer-close" type="button" onClick={onMobileClose} aria-label="Close navigation menu">
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="m18 6-12 12M6 6l12 12" />
        </svg>
      </button>
      <Link className="dashboard-brand" to="/" aria-label="Sweety dashboard" onClick={onMobileClose}>
        <span className="dashboard-brand-mark" aria-hidden="true">S</span>
        <span><strong>Sweety</strong><small>GLUCOSE TRACKER</small></span>
      </Link>

      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav">
        {navigationItems.map(({ page, label, to }) => (
          <Link
            key={page}
            to={to}
            className={`sidebar-link${activePage === page ? " active" : ""}`}
            aria-current={activePage === page ? "page" : undefined}
            aria-label={page === "dashboard" ? "Dashboard" : undefined}
            onClick={onMobileClose}
          >
            <NavigationIcon kind={page === "readings" ? "readings" : page} />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <div className="sidebar-bottom">
        {logoutError && <p className="sidebar-error" role="alert">{logoutError}</p>}
        <div className="sidebar-user">
          <span className="user-avatar" aria-hidden="true">{initials(displayName)}</span>
          <span className="sidebar-user-copy"><strong>{displayName}</strong><small>{user?.email}</small></span>
        </div>
        <button
          className="sidebar-link logout-link"
          type="button"
          onClick={handleLogout}
          aria-label="Log out"
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
        >
          <NavigationIcon kind="logout" /><span>{isLoggingOut ? "Logging out…" : "Log out"}</span>
        </button>
      </div>
    </aside>
  );
}
