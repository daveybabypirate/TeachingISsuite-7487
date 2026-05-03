import { useState } from "react";
import { Link, useLocation } from "wouter";
import { GraduationCap, LogIn, Eye, EyeOff, AlertCircle } from "lucide-react";
import { signIn } from "../lib/auth-client";
import { useAuthStore } from "../store/auth";

export default function Login() {
  const [, setLocation] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuthStore();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn.email({ email, password });
      if (result.error) {
        setError(result.error.message ?? "Login failed");
        return;
      }
      // Fetch user from /api/me
      const res = await fetch("/api/me", { credentials: "include" });
      const data = await res.json() as { data: any };
      if (data.data) setUser(data.data);
      setLocation("/");
    } catch (err: any) {
      setError(err?.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)", padding: "24px" }}>
      <div style={{ width: "100%", maxWidth: "400px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "52px", height: "52px", background: "linear-gradient(135deg, oklch(0.60 0.22 250), oklch(0.68 0.20 195))", borderRadius: "12px", marginBottom: "16px" }}>
            <GraduationCap size={28} color="white" />
          </div>
          <div>
            <div className="font-display" style={{ fontSize: "10px", fontWeight: 700, color: "oklch(0.75 0.18 250)", letterSpacing: "0.08em" }}>TEACHERS</div>
            <div className="font-display" style={{ fontSize: "20px", fontWeight: 800, color: "white", letterSpacing: "0.1em" }}>AREsuite</div>
          </div>
        </div>

        {/* Card */}
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "32px" }}>
          <h1 className="font-display" style={{ fontSize: "18px", fontWeight: 700, color: "white", marginBottom: "8px", textAlign: "center" }}>
            Welcome back
          </h1>
          <p style={{ fontSize: "13px", color: "oklch(0.50 0.05 230)", textAlign: "center", marginBottom: "28px" }}>
            Sign in to your account
          </p>

          {error && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px", background: "oklch(0.20 0.05 15)", border: "1px solid oklch(0.35 0.12 15)", borderRadius: "8px", marginBottom: "20px" }}>
              <AlertCircle size={16} color="oklch(0.65 0.20 15)" />
              <span style={{ fontSize: "13px", color: "oklch(0.75 0.15 15)" }}>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "oklch(0.65 0.06 230)", marginBottom: "6px", fontFamily: "var(--font-mono)", letterSpacing: "0.05em" }}>
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="teacher@school.edu"
                style={{ width: "100%", padding: "10px 14px", background: "oklch(0.10 0.016 250)", border: "1px solid var(--border)", borderRadius: "8px", color: "white", fontSize: "14px", outline: "none", boxSizing: "border-box" }}
                onFocus={(e) => e.target.style.borderColor = "oklch(0.60 0.22 250)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 500, color: "oklch(0.65 0.06 230)", marginBottom: "6px", fontFamily: "var(--font-mono)", letterSpacing: "0.05em" }}>
                PASSWORD
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  style={{ width: "100%", padding: "10px 40px 10px 14px", background: "oklch(0.10 0.016 250)", border: "1px solid var(--border)", borderRadius: "8px", color: "white", fontSize: "14px", outline: "none", boxSizing: "border-box" }}
                  onFocus={(e) => e.target.style.borderColor = "oklch(0.60 0.22 250)"}
                  onBlur={(e) => e.target.style.borderColor = "var(--border)"}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "oklch(0.45 0.04 230)", padding: 0 }}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px", background: loading ? "oklch(0.35 0.12 250)" : "oklch(0.60 0.22 250)", border: "none", borderRadius: "8px", color: "white", fontSize: "14px", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", transition: "all 0.15s" }}
            >
              <LogIn size={16} />
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div style={{ marginTop: "24px", textAlign: "center", fontSize: "13px", color: "oklch(0.50 0.05 230)" }}>
            No account?{" "}
            <Link href="/signup" style={{ color: "oklch(0.70 0.18 250)", textDecoration: "none", fontWeight: 500 }}>
              Sign up as teacher
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
