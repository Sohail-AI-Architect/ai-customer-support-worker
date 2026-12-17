"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Role = "customer" | "agent";

/** Demo session controls (role switch, sign-in/reset, theme toggle) for the public demo. */
export function DemoSessionBar({ role }: { role: Role }) {
  const key = "support-worker-demo-session";
  const [signedIn, setSignedIn] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const v = window.localStorage.getItem(key);
    if (v === "signed-out") setSignedIn(false);
    const stored = window.localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const initial = stored === "dark" || stored === "light" ? stored : (prefersDark ? "dark" : "light");
    setTheme(initial);
    document.documentElement.dataset.theme = initial;
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme, mounted]);

  function signIn() {
    window.localStorage.setItem(key, "signed-in");
    setSignedIn(true);
    window.location.reload();
  }

  function signOutReset() {
    window.localStorage.setItem(key, "signed-out");
    // Clear local demo state only (no real auth/session backend).
    window.localStorage.removeItem("support-worker-chat");
    window.sessionStorage.clear();
    setSignedIn(false);
    window.location.reload();
  }

  const label = role === "customer" ? "Demo Customer" : "Demo Support Agent";
  const hint = role === "customer" ? "demo-customer-1" : "demo-agent-1";

  return (
    <div className="demo-bar">
      <div className="demo-bar-left">
        <span className="demo-pill">{signedIn ? "Signed in" : "Signed out"}</span>
        <span className="demo-role">{label}</span>
        <span className="demo-id">{hint}</span>
      </div>
      <div className="demo-bar-right">
        <Link href="/chat" className={role === "customer" ? "demo-link active" : "demo-link"}>Chat</Link>
        <Link href="/agent" className={role === "agent" ? "demo-link active" : "demo-link"}>Agent Queue</Link>
        <button type="button" className="demo-btn theme-btn" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} aria-label="Toggle theme">
          {mounted && theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        {signedIn ? (
          <button type="button" className="demo-btn" onClick={signOutReset}>Sign out / Reset demo</button>
        ) : (
          <button type="button" className="demo-btn primary" onClick={signIn}>Sign in as demo user</button>
        )}
      </div>
    </div>
  );
}
