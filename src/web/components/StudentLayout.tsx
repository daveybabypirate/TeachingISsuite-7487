import { Link, useLocation } from "wouter";
import { BookOpen, BarChart3, GraduationCap, LogOut, User, Menu, X, Home } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "../store/auth";
import { signOut } from "../lib/auth-client";

const navItems = [
  { path: "/student/classes", label: "My Classes", icon: Home },
  { path: "/student/assignments", label: "Assignments", icon: BookOpen },
  { path: "/student/progress", label: "My Progress", icon: BarChart3 },
];

// Teal accent for student portal
const TEAL = "oklch(0.65 0.18 185)";
const TEAL_DIM = "oklch(0.55 0.14 185)";
const TEAL_BG = "oklch(0.20 0.06 185)";

export function StudentLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuthStore();

  async function handleLogout() {
    await signOut();
    logout();
    window.location.href = "/login";
  }

  const Sidebar = () => (
    <aside
      style={{
        width: "220px",
        flexShrink: 0,
        background: "var(--sidebar)",
        borderRight: "1px solid oklch(0.18 0.04 185)",
        display: "flex",
        flexDirection: "column",
        height: "100vh",
      }}
    >
      {/* Logo */}
      <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid oklch(0.18 0.04 185)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              background: `linear-gradient(135deg, ${TEAL}, oklch(0.55 0.22 200))`,
              borderRadius: "8px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <GraduationCap size={20} color="white" />
          </div>
          <div>
            <div className="font-display" style={{ fontSize: "9px", fontWeight: 700, color: TEAL_DIM, letterSpacing: "0.05em", lineHeight: 1 }}>
              STUDENT
            </div>
            <div className="font-display" style={{ fontSize: "12px", fontWeight: 800, color: "white", letterSpacing: "0.08em", lineHeight: 1.2 }}>
              AREsuite
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "12px 8px" }}>
        {navItems.map(({ path, label, icon: Icon }) => {
          const active = location === path || location.startsWith(path + "/");
          return (
            <Link key={path} href={path}>
              <a
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "9px 12px",
                  borderRadius: "8px",
                  marginBottom: "2px",
                  background: active ? TEAL_BG : "transparent",
                  color: active ? TEAL : "oklch(0.60 0.04 230)",
                  textDecoration: "none",
                  fontSize: "13px",
                  fontWeight: active ? 600 : 400,
                  transition: "all 0.15s",
                  border: `1px solid ${active ? "oklch(0.28 0.08 185)" : "transparent"}`,
                }}
              >
                <Icon size={15} />
                {label}
              </a>
            </Link>
          );
        })}
      </nav>

      {/* User footer */}
      <div style={{ padding: "12px 8px", borderTop: "1px solid oklch(0.18 0.04 185)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", marginBottom: "4px" }}>
          <div
            style={{
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              background: `linear-gradient(135deg, ${TEAL}, oklch(0.55 0.22 200))`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <User size={13} color="white" />
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: "white", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user?.name ?? "Student"}
            </div>
            <div style={{ fontSize: "10px", color: "oklch(0.45 0.04 230)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {user?.email}
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 12px",
            borderRadius: "6px",
            background: "transparent",
            border: "none",
            color: "oklch(0.50 0.04 230)",
            fontSize: "12px",
            cursor: "pointer",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "#f43f5e"; (e.currentTarget as HTMLButtonElement).style.background = "oklch(0.18 0.04 15)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "oklch(0.50 0.04 230)"; (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  );

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden", background: "var(--background)" }}>
      {/* Desktop sidebar */}
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex" }}
          onClick={() => setMobileOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ display: "flex" }}>
            <Sidebar />
          </div>
        </div>
      )}

      {/* Main area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Mobile header */}
        <div
          className="flex md:hidden"
          style={{
            height: "56px",
            background: "var(--sidebar)",
            borderBottom: "1px solid oklch(0.18 0.04 185)",
            alignItems: "center",
            padding: "0 16px",
            gap: "12px",
          }}
        >
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            style={{ background: "none", border: "none", color: TEAL, cursor: "pointer", padding: 4 }}
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <span className="font-display" style={{ fontSize: "13px", fontWeight: 700, color: TEAL }}>AREsuite Student</span>
        </div>

        {/* Scroll container */}
        <main style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {children}
        </main>
      </div>
    </div>
  );
}
