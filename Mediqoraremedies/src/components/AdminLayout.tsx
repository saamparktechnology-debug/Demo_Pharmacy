"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Pill, Layers, SlidersHorizontal, Building2, ClipboardList,
  ShoppingCart, History, Users, RotateCcw, MessageSquare, BookOpen,
  BarChart3, Clock, UserCog, Activity, Settings, LogOut
} from "lucide-react";
import { withBase } from "@/lib/format";

interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const OVERVIEW: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
];
const INVENTORY: NavItem[] = [
  { href: "/medicines", label: "Medicines", icon: <Pill size={17} /> },
  { href: "/batches", label: "Batches & Stock", icon: <Layers size={17} /> },
  { href: "/adjust-stock", label: "Stock Adjustment", icon: <SlidersHorizontal size={17} />, adminOnly: true },
  { href: "/suppliers", label: "Suppliers", icon: <Building2 size={17} />, adminOnly: true },
  { href: "/purchase", label: "Purchase Orders", icon: <ClipboardList size={17} /> },
  { href: "/supplier-messages", label: "Supplier Messages", icon: <MessageSquare size={17} /> },
];
const SALES: NavItem[] = [
  { href: "/sales", label: "New Sale / POS", icon: <ShoppingCart size={17} /> },
  { href: "/sales-history", label: "Sales History", icon: <History size={17} /> },
  { href: "/customers", label: "Customers", icon: <Users size={17} /> },
  { href: "/returns", label: "Returns", icon: <RotateCcw size={17} /> },
  { href: "/patient-messages", label: "Customer Messages", icon: <MessageSquare size={17} /> },
];
const FINANCE: NavItem[] = [
  { href: "/ledger", label: "Ledger", icon: <BookOpen size={17} />, adminOnly: true },
  { href: "/reports", label: "Analytics", icon: <BarChart3 size={17} />, adminOnly: true },
  { href: "/expiry", label: "Expiry Report", icon: <Clock size={17} /> },
];
const ADMIN: NavItem[] = [
  { href: "/users", label: "User Management", icon: <UserCog size={17} />, adminOnly: true },
  { href: "/activity-log", label: "Activity Log", icon: <Activity size={17} />, adminOnly: true },
  { href: "/settings", label: "Settings", icon: <Settings size={17} />, adminOnly: true },
];

const TITLES: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/medicines": "Medicines",
  "/batches": "Batches & Stock",
  "/adjust-stock": "Stock Adjustment",
  "/suppliers": "Suppliers",
  "/purchase": "Purchase Orders",
  "/supplier-messages": "Supplier Messages",
  "/sales": "New Sale / POS",
  "/sales-history": "Sales History",
  "/customers": "Customers",
  "/returns": "Returns & Refunds",
  "/patient-messages": "Customer Messages",
  "/ledger": "Account Ledger",
  "/reports": "Analytics & Reports",
  "/expiry": "Expiry Report",
  "/users": "User Management",
  "/activity-log": "Activity Log",
  "/settings": "Settings",
};

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobOpen, setMobOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [storeName, setStoreName] = useState("Mediqora Remedies");
  const [badges, setBadges] = useState<Record<string, number>>({});
  const [seenBadges, setSeenBadges] = useState<Record<string, number>>({});

  function readSeen(): Record<string, number> {
    try {
      return JSON.parse(localStorage.getItem("mediqora_seen_badges") || "{}");
    } catch {
      return {};
    }
  }

  function writeSeen(next: Record<string, number>) {
    setSeenBadges(next);
    try {
      localStorage.setItem("mediqora_seen_badges", JSON.stringify(next));
    } catch {}
  }

  function loadBadges(currentPath?: string) {
    fetch(withBase("/api/sidebar-badges"))
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.badges) return;
        const incoming: Record<string, number> = d.badges;
        setBadges(incoming);
        const prevSeen = readSeen();
        const nextSeen: Record<string, number> = { ...prevSeen };
        for (const [k, v] of Object.entries(incoming)) {
          if ((nextSeen[k] ?? 0) > v) nextSeen[k] = v;
        }
        const activePath = currentPath || window.location.pathname;
        if (activePath && incoming[activePath] !== undefined) {
          nextSeen[activePath] = incoming[activePath];
        }
        writeSeen(nextSeen);
      })
      .catch(() => {});
  }

  useEffect(() => {
    if (window.innerWidth > 1024 && localStorage.getItem("mediqora_sb_collapsed") === "1") {
      document.body.classList.add("sb-collapsed");
    }
    setSeenBadges(readSeen());
    fetch(withBase("/api/auth/me"))
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || !["admin", "staff"].includes(d.user.role)) {
          router.replace("/login");
          return;
        }
        setUser(d.user);
        if (d.settings?.store_name) setStoreName(d.settings.store_name);
      })
      .catch(() => {});

    loadBadges(pathname);
    const timer = setInterval(() => loadBadges(), 30000);
    const onRefresh = () => loadBadges();
    window.addEventListener("mediqora:refresh-badges", onRefresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("mediqora:refresh-badges", onRefresh);
    };
  }, [router]);

  useEffect(() => {
    if (badges[pathname] !== undefined) {
      const nextSeen = { ...readSeen(), [pathname]: badges[pathname] };
      writeSeen(nextSeen);
    }
    loadBadges(pathname);
  }, [pathname]);

  function handleToggle() {
    if (window.innerWidth > 1024) {
      const c = document.body.classList.toggle("sb-collapsed");
      localStorage.setItem("mediqora_sb_collapsed", c ? "1" : "0");
    } else {
      setMobOpen((v) => !v);
    }
  }

  async function handleLogout() {
    await fetch(withBase("/api/auth/logout"), { method: "POST" });
    router.replace("/login");
  }

  const isAdmin = user?.role === "admin";
  const renderGroup = (items: NavItem[]) =>
    items
      .filter((it) => !it.adminOnly || isAdmin)
      .map((it) => {
        const total = badges[it.href] || 0;
        const seen = seenBadges[it.href] || 0;
        const count = pathname === it.href ? 0 : Math.max(0, total - seen);
        return (
          <li key={it.href}>
            <Link
              href={it.href}
              title={it.label}
              className={pathname === it.href ? "active" : ""}
              onClick={() => setMobOpen(false)}
            >
              <span className="ni">{it.icon}</span>
              <span>{it.label}</span>
              {count > 0 && <span className="sb-badge">{count > 99 ? "99+" : count}</span>}
            </Link>
          </li>
        );
      });

  const initial = (user?.name || "A").charAt(0).toUpperCase();
  const title = pathname.startsWith("/invoice/") ? "Tax Invoice" : TITLES[pathname] || "Admin Portal";

  return (
    <div className="app-layout">
      <div className={`mob-overlay ${mobOpen ? "open" : ""}`} onClick={() => setMobOpen(false)} />
      <nav className={`sidebar ${mobOpen ? "open" : ""}`} id="sidebar">
        <div className="sb-head">
          <div className="sb-icon" style={{ background: "rgba(255,255,255,.12)", padding: 5 }}>
            <img src={withBase("/img/logo.png")} alt={storeName} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </div>
          <div>
            <span className="sb-title">{storeName}</span>
            <span className="sb-portal">{isAdmin ? "Admin Portal" : "Staff Portal"}</span>
          </div>
        </div>

        <div className="sb-section">Overview</div>
        <ul className="sb-nav">{renderGroup(OVERVIEW)}</ul>

        <div className="sb-section">Inventory</div>
        <ul className="sb-nav">{renderGroup(INVENTORY)}</ul>

        <div className="sb-section">Sales</div>
        <ul className="sb-nav">{renderGroup(SALES)}</ul>

        <div className="sb-section">Finance &amp; Reports</div>
        <ul className="sb-nav">{renderGroup(FINANCE)}</ul>

        <div className="sb-section">Administration</div>
        <ul className="sb-nav">
          {renderGroup(ADMIN)}
          <li>
            <button type="button" title="Sign Out" onClick={handleLogout}>
              <span className="ni"><LogOut size={17} /></span>
              Sign Out
            </button>
          </li>
        </ul>
      </nav>

      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-btn"
              id="menuBtn"
              aria-label="Toggle navigation"
              onClick={handleToggle}
            >
              <span /><span /><span />
            </button>
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-right">
            <Link href="/sales" className="topbar-new no-print">+ New Sale</Link>
            <div className="user-chip">
              <div className="u-avatar">{initial}</div>
              <span className="u-name">{user?.name || "Loading..."}</span>
            </div>
          </div>
        </header>
        <div className="page-wrap">{children}</div>
      </div>
    </div>
  );
}
