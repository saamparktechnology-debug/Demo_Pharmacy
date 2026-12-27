import React from "react";
import { ReceiptIndianRupee, Clock, Users } from "lucide-react";
import { withBase } from "@/lib/format";

export function AuthShowcase({ storeName = "Mediqora Remedies" }: { storeName?: string }) {
  return (
    <div className="glass-panel">
      <div className="auth-logo">
        <div className="auth-logo-icon" style={{ background: "rgba(255,255,255,.14)", padding: 6 }}>
          <img src={withBase("/img/logo.png")} alt={storeName} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
        </div>
        <div className="auth-logo-text">
          <div className="glass-badge">Pharmaceutical ERP &bull; India</div>
          <h1>{storeName}</h1>
        </div>
      </div>
      <p className="glass-lead">
        Complete pharmacy billing, batch &amp; expiry control, GST invoicing, and supplier-customer coordination &mdash; built for speed, accuracy, and daily counter operations.
      </p>
      <div className="glass-feats">
        <div className="glass-feat">
          <div className="glass-feat-ico" style={{ background: "linear-gradient(135deg,#0d9488,#0f766e)" }}>
            <ReceiptIndianRupee size={20} />
          </div>
          <div>
            <div className="glass-feat-title">Smart POS &amp; GST Billing (&#8377;)</div>
            <div className="glass-feat-sub">Instant strip/unit billing, HSN &amp; GST-inclusive MRP invoices</div>
          </div>
        </div>
        <div className="glass-feat">
          <div className="glass-feat-ico" style={{ background: "linear-gradient(135deg,#ea580c,#c2410c)" }}>
            <Clock size={20} />
          </div>
          <div>
            <div className="glass-feat-title">Batch, Expiry &amp; Rack Alerts</div>
            <div className="glass-feat-sub">Automated low-stock, 30/90-day expiry &amp; rack tracking</div>
          </div>
        </div>
        <div className="glass-feat">
          <div className="glass-feat-ico" style={{ background: "linear-gradient(135deg,#2563eb,#1d4ed8)" }}>
            <Users size={20} />
          </div>
          <div>
            <div className="glass-feat-title">Supplier &amp; Customer Portals</div>
            <div className="glass-feat-sub">Purchase orders, digital receipts, returns &amp; ledger sync</div>
          </div>
        </div>
      </div>
    </div>
  );
}
