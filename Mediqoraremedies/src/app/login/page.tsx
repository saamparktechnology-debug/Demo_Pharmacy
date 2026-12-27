"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Lock, Eye, EyeOff } from "lucide-react";
import { AuthBrand } from "@/components/AuthBrand";
import { withBase } from "@/lib/format";

export default function AdminLoginPage() {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [flipping, setFlipping] = useState(false);

  function goForgot(e: React.MouseEvent) {
    e.preventDefault();
    setFlipping(true);
    setTimeout(() => router.push("/forgot-password?portal=admin"), 400);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch(withBase("/api/auth/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ portal: "admin", login, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.replace("/dashboard");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-shell-single">
        <div className={`auth-card ${flipping ? "auth-flip-out" : ""}`}>
          <AuthBrand />
          <h2 className="auth-h2">Welcome Back</h2>
          <p className="auth-sub">Sign in to Mediqora Remedies Admin &amp; Staff</p>
          {error && <div className="alert alert-danger">{error}</div>}
          <form onSubmit={onSubmit}>
            <div className="form-group">
              <label className="form-label">Username or Email</label>
              <div className="auth-input-wrap">
                <span className="auth-input-ico"><User size={17} /></span>
                <input
                  type="text"
                  value={login}
                  onChange={(e) => setLogin(e.target.value.trimStart())}
                  onBlur={(e) => setLogin(e.target.value.trim())}
                  onPaste={(e) => { e.preventDefault(); setLogin(e.clipboardData.getData("text").trim()); }}
                  placeholder="Username or Email"
                  required
                  autoFocus
                />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: 20 }}>
              <label className="form-label">Password</label>
              <div className="auth-input-wrap">
                <span className="auth-input-ico"><Lock size={17} /></span>
                <input
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onPaste={(e) => { e.preventDefault(); setPassword(e.clipboardData.getData("text").trim()); }}
                  placeholder="Password"
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  aria-label="Toggle password"
                  onClick={() => setShowPwd((v) => !v)}
                >
                  {showPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-glass-primary btn-block btn-lg" disabled={loading}>
              {loading ? "Signing In..." : "Sign In"}
            </button>
            <div style={{ textAlign: "right", marginTop: 10 }}>
              <Link href="/forgot-password?portal=admin" onClick={goForgot} style={{ fontSize: ".82rem", color: "#99f6e4" }}>
                Forgot password?
              </Link>
            </div>
          </form>
          <div className="auth-divider">Other Portals</div>
          <div className="portal-pills">
            <Link href="/supplier-login" className="portal-pill">Supplier Portal</Link>
            <Link href="/customer-login" className="portal-pill">Customer Portal</Link>
          </div>
          <div className="auth-footer">&copy; {new Date().getFullYear()} Mediqora Remedies</div>
        </div>
      </div>
    </div>
  );
}
