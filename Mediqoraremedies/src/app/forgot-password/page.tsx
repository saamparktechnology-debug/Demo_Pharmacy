"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Mail, KeyRound, Lock } from "lucide-react";
import { withBase } from "@/lib/format";
import { AuthBrand } from "@/components/AuthBrand";

function ForgotPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const initialPortal = params.get("portal") || "admin";
  const [portal, setPortal] = useState(
    ["admin", "supplier", "customer"].includes(initialPortal) ? initialPortal : "admin"
  );
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [flipping, setFlipping] = useState(false);

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setLoading(true);
    try {
      const res = await fetch(withBase("/api/auth/forgot-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", portal, email }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Request failed.");
      } else {
        setMsg(d.message);
        setStep("reset");
      }
    } catch {
      setErr("Network error.");
    } finally {
      setLoading(false);
    }
  }

  async function submitReset(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");
    setLoading(true);
    try {
      const res = await fetch(withBase("/api/auth/forgot-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset", portal, email, code, password }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Reset failed.");
      } else {
        setMsg("Password updated! Redirecting to login...");
        setTimeout(() => setFlipping(true), 250);
        setTimeout(() => router.replace(backHref), 850);
      }
    } catch {
      setErr("Network error.");
    } finally {
      setLoading(false);
    }
  }

  const backHref = portal === "supplier" ? "/supplier-login" : portal === "customer" ? "/customer-login" : "/login";

  return (
    <div className={`auth-card ${flipping ? "auth-flip-out" : ""}`}>
      <AuthBrand />
      <h2 className="auth-h2">Forgot Password</h2>
      <p className="auth-sub">Reset your Mediqora Remedies account password</p>
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {step === "request" ? (
        <form onSubmit={requestReset}>
          <div className="form-group">
            <label className="form-label">Portal</label>
            <select className="form-control" value={portal} onChange={(e) => setPortal(e.target.value)}>
              <option value="admin">Admin &amp; Staff</option>
              <option value="supplier">Supplier Portal</option>
              <option value="customer">Customer Portal</option>
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Registered Email</label>
            <div className="auth-input-wrap">
              <span className="auth-input-ico"><Mail size={17} /></span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required autoFocus />
            </div>
          </div>
          <button type="submit" className="btn btn-glass-primary btn-block btn-lg" disabled={loading}>
            {loading ? "Sending..." : "Send Reset Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={submitReset}>
          <div className="form-group">
            <label className="form-label">6-Digit Reset Code</label>
            <div className="auth-input-wrap">
              <span className="auth-input-ico"><KeyRound size={17} /></span>
              <input type="text" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Enter 6-digit code" required />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">New Password</label>
            <div className="auth-input-wrap">
              <span className="auth-input-ico"><Lock size={17} /></span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 6 characters" required minLength={6} />
            </div>
          </div>
          <button type="submit" className="btn btn-glass-primary btn-block btn-lg" disabled={loading}>
            {loading ? "Updating..." : "Reset Password"}
          </button>
        </form>
      )}

      <div className="auth-divider">Back to Sign In</div>
      <div className="portal-pills">
        <Link
          href={backHref}
          className="portal-pill full"
          onClick={(e) => {
            e.preventDefault();
            setFlipping(true);
            setTimeout(() => router.push(backHref), 400);
          }}
        >
          Return to Login
        </Link>
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="auth-page">
      <div className="auth-shell-single">
        <Suspense fallback={<div className="auth-card"><p>Loading...</p></div>}>
          <ForgotPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
