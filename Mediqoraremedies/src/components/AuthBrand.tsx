"use client";

import React from "react";
import { withBase } from "@/lib/format";

export function AuthBrand() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: 16 }}>
      <div
        style={{
          width: 68,
          height: 68,
          borderRadius: 18,
          background: "rgba(255,255,255,.14)",
          border: "1px solid rgba(255,255,255,.28)",
          padding: 10,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          boxShadow: "0 10px 26px rgba(0,0,0,.25)",
          marginBottom: 10,
        }}
      >
        <img
          src={withBase("/img/logo.png")}
          alt="Mediqora Remedies"
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      </div>
      <div
        style={{
          fontSize: "1.45rem",
          fontWeight: 900,
          color: "#fff",
          letterSpacing: "-.01em",
          textAlign: "center",
          textShadow: "0 2px 10px rgba(0,0,0,.28)",
        }}
      >
        Mediqora Remedies
      </div>
    </div>
  );
}
