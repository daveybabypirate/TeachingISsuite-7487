import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { GraduationCap, UserPlus, LogIn, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import { signUp, signIn } from "../lib/auth-client";
import { useAuthStore } from "../store/auth";

type ClassroomInfo = { id: string; name: string; subject: string | null; grade: string | null };

export default function Join() {
  const params = useParams<{ code: string }>();
  const code = params.code?.toUpperCase() ?? "";
  const [, setLocation] = useLocation();

  const [classroom, setClassroom] = useState<ClassroomInfo | null>(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [infoError, setInfoError] = useState("");

  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const { setUser } = useAuthStore();

  useEffect(() => {
    fetch(`/api/join/${code}`)
      .then((r) => r.json())
      .then((data: any) => {
        if (data.error) setInfoError(data.error);
        else setClassroom(data.data?.classroom);
      })
      .catch(() => setInfoError("Could not load classroom info"))
      .finally(() => setLoadingInfo(false));
  }, [code]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError("");
    setLoading(true);

    try {
      // 1. Create account or log in
      if (mode === "signup") {
        if (password.length < 8) {
          setFormError("Password must be at least 8 characters");
          setLoading(false);
          return;
        }
        const result = await signUp.email({ name, email, password, role: "student" } as any);
        if (result.error) {
          setFormError(result.error.message ?? "Signup failed");
          setLoading(false);
          return;
        }
      } else {
        const result = await signIn.email({ email, password });
        if (result.error) {
          setFormError(result.error.message ?? "Login failed");
          setLoading(false);
          return;
        }
      }

      // 2. Enroll in classroom
      const enrollRes = await fetch(`/api/join/${code}/enroll`, {
        method: "POST",
        credentials: "include",
      });
      if (!enrollRes.ok) {
        const data = await enrollRes.json() as any;
        setFormError(data.error ?? "Could not enroll");
        setLoading(false);
        return;
      }

      // 3. Get user
      const meRes = await fetch("/api/me", { credentials: "include" });
      const meData = await meRes.json() as { data: any };
      if (meData.data) setUser(meData.data);

      setDone(true);
      setTimeout(() => setLocation("/student/classes"), 2000);
    } catch (err: any) {
      setFormError(err?.message ?? "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "10px 14px",
    background: "oklch(0.10 0.016 250)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    color: "white",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box" as const,
  };

  if (loadingInfo) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)" }}>
        <div style={{ fontSize: "14px", color: "oklch(0.55 0.06 230)", fontFamily: "var(--font-mono)" }}>Loading…</div>
      </div>
    );
  }

  if (infoError || !classroom) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)", padding: "24px" }}>
        <div style={{ textAlign: "center" }}>
          <AlertCircle size={40} color="oklch(0.55 0.15 15)" style={{ margin: "0 auto 16px" }} />
          <h2 className="font-display" style={{ fontSize: "18px", color: "white", marginBottom: "8px" }}>Invalid Join Link</h2>
          <p style={{ fontSize: "14px", color: "oklch(0.50 0.05 230)" }}>{infoError || "This classroom link doesn't exist."}</p>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)", padding: "24px" }}>
        <div style={{ textAlign: "center" }}>
          <CheckCircle2 size={48} color="oklch(0.70 0.20 145)" style={{ margin: "0 auto 16px" }} />
          <h2 className="font-display" style={{ fontSize: "20px", color: "white", marginBottom: "8px" }}>You're in!</h2>
          <p style={{ fontSize: "14px", color: "oklch(0.60 0.06 230)" }}>
            Enrolled in <strong style={{ color: "oklch(0.75 0.18 250)" }}>{classroom.name}</strong>. Redirecting…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)", padding: "24px" }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: "48px", height: "48px", background: "linear-gradient(135deg, oklch(0.60 0.22 250), oklch(0.68 0.20 195))", borderRadius: "12px", marginBottom: "12px" }}>
            <GraduationCap size={24} color="white" />
          </div>
          <div className="font-display" style={{ fontSize: "14px", fontWeight: 800, color: "white", letterSpacing: "0.1em" }}>AREsuite</div>
        </div>

        {/* Classroom badge */}
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div style={{ display: "inline-block", padding: "8px 20px", background: "oklch(0.14 0.025 250)", border: "1px solid oklch(0.25 0.05 250)", borderRadius: "20px" }}>
            <span style={{ fontSize: "12px", color: "oklch(0.65 0.15 250)", fontFamily: "var(--font-mono)" }}>Joining: </span>
            <span style={{ fontSize: "13px", color: "white", fontWeight: 600 }}>{classroom.name}</span>
            {classroom.subject && <span style={{ fontSize: "12px", color: "oklch(0.55 0.06 230)", marginLeft: "8px" }}>· {classroom.subject}</span>}
          </div>
        </div>

        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "12px", padding: "28px" }}>
          {/* Toggle */}
          <div style={{ display: "flex", background: "oklch(0.10 0.016 250)", borderRadius: "8px", padding: "4px", marginBottom: "24px" }}>
            {(["signup", "login"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: 600, transition: "all 0.15s", background: mode === m ? "oklch(0.60 0.22 250)" : "transparent", color: mode === m ? "white" : "oklch(0.55 0.06 230)" }}
              >
                {m === "signup" ? "New student" : "Already have account"}
              </button>
            ))}
          </div>

          {formError && (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "12px", background: "oklch(0.20 0.05 15)", border: "1px solid oklch(0.35 0.12 15)", borderRadius: "8px", marginBottom: "20px" }}>
              <AlertCircle size={16} color="oklch(0.65 0.20 15)" />
              <span style={{ fontSize: "13px", color: "oklch(0.75 0.15 15)" }}>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {mode === "signup" && (
              <div>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 500, color: "oklch(0.65 0.06 230)", marginBottom: "6px", fontFamily: "var(--font-mono)", letterSpacing: "0.05em" }}>
                  YOUR NAME
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Alex Smith"
                  style={inputStyle}
                  onFocus={(e) => e.target.style.borderColor = "oklch(0.60 0.22 250)"}
                  onBlur={(e) => e.target.style.borderColor = "var(--border)"}
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 500, color: "oklch(0.65 0.06 230)", marginBottom: "6px", fontFamily: "var(--font-mono)", letterSpacing: "0.05em" }}>
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="student@email.com"
                style={inputStyle}
                onFocus={(e) => e.target.style.borderColor = "oklch(0.60 0.22 250)"}
                onBlur={(e) => e.target.style.borderColor = "var(--border)"}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 500, color: "oklch(0.65 0.06 230)", marginBottom: "6px", fontFamily: "var(--font-mono)", letterSpacing: "0.05em" }}>
                PASSWORD
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Minimum 8 characters"
                  style={{ ...inputStyle, paddingRight: "40px" }}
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
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "12px", background: loading ? "oklch(0.35 0.12 250)" : "oklch(0.60 0.22 250)", border: "none", borderRadius: "8px", color: "white", fontSize: "14px", fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", transition: "all 0.15s", marginTop: "4px" }}
            >
              {mode === "signup" ? <UserPlus size={16} /> : <LogIn size={16} />}
              {loading ? "Joining…" : mode === "signup" ? "Create account & join" : "Sign in & join"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
