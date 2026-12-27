"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { withBase } from "@/lib/format";

export default function CustomerProfilePage() {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  useEffect(() => {
    fetch(withBase("/api/auth/me")).then((r) => r.json()).then((d) => setUser(d.user));
  }, []);

  return (
    <PortalShell type="customer" title="My Profile">
      <div className="page-hdr"><div><h1 className="page-title">My Profile</h1></div></div>
      <div className="card" style={{ maxWidth: 520 }}>
        <div className="card-body">
          <p><strong>Name:</strong> {user?.name || "—"}</p>
          <p style={{ marginTop: 8 }}><strong>Portal:</strong> Customer Account</p>
        </div>
      </div>
    </PortalShell>
  );
}
