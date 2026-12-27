"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, ClipboardList, User, MessageSquare, RotateCcw, LogOut } from "lucide-react";
import { withBase } from "@/lib/format";

export function PortalShell({
  type,
  title,
  children,
}: {
  type: "supplier" | "customer";
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const sbRef = useRef<HTMLElement>(null);
  const [mobOpen, setMobOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [storeName, setStoreName] = useState("Mediqora Remedies");

  useLayoutEffect(() => {
    if (sbRef.current) {
      const saved = Number(sessionStorage.getItem("mediqora_portal_sb_scroll") || 0);
      if (saved > 0) sbRef.current.scrollTop = saved;
    }
  }, [pathname]);

  function handleSbScroll() {
    if (sbRef.current) {
      sessionStorage.setItem("mediqora_portal_sb_scroll", String(sbRef.current.scrollTop));
    }
  }

  useEffect(() => {
    fetch(withBase("/api/auth/me"))
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || d.user.role !== type) {
          router.replace(type === "supplier" ? "/supplier-login" : "/customer-login");
          return;
        }
        setUser(d.user);
        if (d.settings?.store_name) setStoreName(d.settings.store_name);
      })
      .catch(() => {});
  }, [router, type]);

  async function handleLogout() {
    await fetch(withBase("/api/auth/logout"), { method: "POST" });
    router.replace(type === "supplier" ? "/supplier-login" : "/customer-login");
  }

  const nav =
    type === "supplier"
      ? [
          { href: "/supplier", label: "Dashboard", icon: <LayoutDashboard size={17} /> },
          { href: "/supplier/orders", label: "Purchase Orders", icon: <ClipboardList size={17} /> },
          { href: "/supplier/profile", label: "My Profile", icon: <User size={17} /> },
          { href: "/supplier/contact", label: "Contact Store", icon: <MessageSquare size={17} /> },
        ]
      : [
          { href: "/customer", label: "My Dashboard", icon: <LayoutDashboard size={17} /> },
          { href: "/customer/orders", label: "My Orders", icon: <ClipboardList size={17} /> },
          { href: "/customer/returns", label: "Return Request", icon: <RotateCcw size={17} /> },
          { href: "/customer/messages", label: "Messages", icon: <MessageSquare size={17} /> },
          { href: "/customer/profile", label: "My Profile", icon: <User size={17} /> },
        ];

  const initial = (user?.name || "U").charAt(0).toUpperCase();

  return (
    <div className="app-layout">
      <div className={`mob-overlay ${mobOpen ? "open" : ""}`} onClick={() => setMobOpen(false)} />
      <nav ref={sbRef} onScroll={handleSbScroll} className={`sidebar ${mobOpen ? "open" : ""}`} style={{ background: type === "supplier" ? "#062319" : "#1e1038" }}>
        <div className="sb-head">
          <div className="sb-icon" style={{ background: "rgba(255,255,255,.12)", padding: 5 }}>
            <img src={withBase("/img/logo.png")} alt={storeName} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </div>
          <div>
            <span className="sb-title">{storeName}</span>
            <span className="sb-portal">{type === "supplier" ? "Supplier Portal" : "Customer Portal"}</span>
          </div>
        </div>
        <div className="sb-section">Menu</div>
        <ul className="sb-nav">
          {nav.map((it) => (
            <li key={it.href}>
              <Link href={it.href} className={pathname === it.href ? "active" : ""} onClick={() => { handleSbScroll(); setMobOpen(false); }}>
                <span className="ni">{it.icon}</span>
                {it.label}
              </Link>
            </li>
          ))}
          <li>
            <button type="button" onClick={handleLogout}>
              <span className="ni"><LogOut size={17} /></span>
              Sign Out
            </button>
          </li>
        </ul>
      </nav>
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="menu-btn" onClick={() => setMobOpen((v) => !v)}>
              <span /><span /><span />
            </button>
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-right">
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
