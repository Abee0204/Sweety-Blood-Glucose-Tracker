import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import AppSidebar from "./AppSidebar";

type AppPage = "dashboard" | "readings" | "settings";

interface AppPageLayoutProps {
  activePage: AppPage;
  children: ReactNode;
  mainClassName?: string;
}

export default function AppPageLayout({
  activePage,
  children,
  mainClassName,
}: AppPageLayoutProps) {
  const mainClasses = ["dashboard-main", mainClassName].filter(Boolean).join(" ");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const closeMobileDrawer = useCallback(() => setMobileDrawerOpen(false), []);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktopQuery.matches) setMobileDrawerOpen(false);
    };
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeOnDesktop);
  }, []);

  useEffect(() => {
    if (!mobileDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    const hamburgerButton = hamburgerRef.current;
    document.body.style.overflow = "hidden";
    sidebarRef.current?.querySelector<HTMLElement>(".sidebar-nav a")?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileDrawer();
        return;
      }

      if (event.key !== "Tab" || !sidebarRef.current) return;
      const focusableItems = Array.from(
        sidebarRef.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"),
      );
      const firstItem = focusableItems[0];
      const lastItem = focusableItems[focusableItems.length - 1];
      if (!firstItem || !lastItem) return;

      if (event.shiftKey && (document.activeElement === firstItem || !sidebarRef.current.contains(document.activeElement))) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && (document.activeElement === lastItem || !sidebarRef.current.contains(document.activeElement))) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      hamburgerButton?.focus();
    };
  }, [closeMobileDrawer, mobileDrawerOpen]);

  return (
    <div className="dashboard-viewport">
      {mobileDrawerOpen && (
        <button
          className="mobile-drawer-backdrop"
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMobileDrawer}
        />
      )}
      <div className="dashboard-layout">
        <header className="mobile-app-header">
          <button
            ref={hamburgerRef}
            className="mobile-menu-button"
            type="button"
            aria-label={mobileDrawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileDrawerOpen}
            aria-controls="app-navigation-drawer"
            onClick={() => setMobileDrawerOpen((isOpen) => !isOpen)}
          >
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Link className="mobile-app-brand" to="/" aria-label="Sweety dashboard">
            <span className="dashboard-brand-mark" aria-hidden="true">S</span>
            <span><strong>Sweety</strong><small>GLUCOSE TRACKER</small></span>
          </Link>
        </header>
        <AppSidebar
          activePage={activePage}
          mobileOpen={mobileDrawerOpen}
          onMobileClose={closeMobileDrawer}
          sidebarRef={sidebarRef}
        />
        <main className={mainClasses}>{children}</main>
      </div>
    </div>
  );
}
