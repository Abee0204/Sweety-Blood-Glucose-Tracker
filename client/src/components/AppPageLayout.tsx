import type { ReactNode } from "react";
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

  return (
    <div className="dashboard-viewport">
      <div className="dashboard-layout">
        <AppSidebar activePage={activePage} />
        <main className={mainClasses}>{children}</main>
      </div>
    </div>
  );
}
