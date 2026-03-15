"use client";

import { useState, useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  Handshake,
  Landmark,
  Bot,
  GitBranch,
  Settings,
  LogOut,
  ChevronLeft,
  Menu,
} from "lucide-react";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeSelector } from "@/components/theme-selector";

const NAV_ITEMS = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/loans", icon: Landmark, label: "Loans" },
  { href: "/partners", icon: Handshake, label: "Partners" },
  { href: "/agents", icon: Bot, label: "Agents" },
  { href: "/pipeline", icon: GitBranch, label: "Pipeline" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

interface SessionUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
}

function OperationsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/session", { credentials: "include" });
      const data = await res.json();
      if (data.authenticated && data.user) {
        setUser(data.user);
      } else {
        setUser(null);
        if (pathname !== "/login") router.push("/login");
      }
    } catch {
      setUser(null);
      if (pathname !== "/login") router.push("/login");
    }
    setAuthChecked(true);
  }, [pathname, router]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST", credentials: "include" }).catch(() => {});
    setUser(null);
    router.push("/login");
  };

  // Login page renders without the shell
  if (pathname === "/login") {
    return <>{children}</>;
  }

  // Loading state
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  // Not authenticated — redirect handled in useEffect
  if (!user) return null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[85vw] max-w-[280px] sm:w-64 bg-sidebar border-r border-sidebar-border
          transform transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto lg:w-64
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="p-4 border-b border-sidebar-border">
            <div className="flex items-center justify-between">
              <Link href="/dashboard" className="flex items-center gap-3">
                <Image
                  src="/assets/usdv-logo-white.png"
                  alt="USDV Capital"
                  width={120}
                  height={32}
                  className="h-8 w-auto invert dark:invert-0"
                />
              </Link>
              <button
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-2 -mr-2 rounded-lg text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50 active:bg-sidebar-accent"
              >
                <ChevronLeft className="size-5" />
              </button>
            </div>
            <p className="text-[10px] tracking-[2px] uppercase text-sidebar-foreground/50 mt-2">
              Inspire
            </p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-3 lg:py-2.5 rounded-lg text-sm font-medium
                    transition-colors
                    ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                    }`}
                >
                  <item.icon className="size-4 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-3 border-t border-sidebar-border space-y-2">
            <ThemeSelector />
            <div className="px-3 py-2">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user.firstName || user.email}
              </p>
              <p className="text-xs text-sidebar-foreground/60 truncate">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm
                text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground
                transition-colors"
            >
              <LogOut className="size-4 shrink-0" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-20 bg-background border-b border-border px-4 py-3 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="p-2 -ml-2 rounded-lg hover:bg-accent active:bg-accent/80">
            <Menu className="size-5" />
          </button>
          <span className="text-sm font-medium">USDV Operations</span>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 min-w-0 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}

export default function OperationsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ThemeProvider>
      <OperationsShell>{children}</OperationsShell>
    </ThemeProvider>
  );
}
