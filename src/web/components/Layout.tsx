import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  Upload,
  BarChart3,
  GraduationCap,
  Menu,
  X,
  ChevronRight,
  LogOut,
  User,
} from "lucide-react";
import { useState } from "react";
import { useStore } from "../store";
import { useAuthStore } from "../store/auth";
import { signOut } from "../lib/auth-client";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/classrooms", label: "Classrooms", icon: Users },
  { path: "/lessons", label: "Lessons", icon: BookOpen },
  { path: "/assignments", label: "Assignments", icon: ClipboardList },
  { path: "/import-grade", label: "Import & Grade", icon: Upload },
  { path: "/insights", label: "Insights", icon: BarChart3 },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuthStore();
  const classrooms = useStore((s) => s.classrooms);
  const assignments = useStore((s) => s.assignments);
  const totalStudents = classrooms.reduce((a, c) => a + c.students.length, 0);
  const gradedCount = assignments.filter((a) => a.status === "graded").length;

  async function handleLogout() {
    await signOut();
    logout();
    window.location.href = "/login";
  }

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      {/* Sidebar */}
      <aside
        style={{
          width: "240px",
          flexShrink: 0,
          background: "var(--sidebar)",
          borderRight: "1px solid oklch(0.20 0.022 250)",
          display: "flex",
          flexDirection: "column",
          zIndex: 40,
        }}
        className="hidden md:flex"
      >
        {/* Logo */}
        <div style={{ padding: "20px 16px 16px", borderBottom: "1px solid oklch(0.18 0.022 250)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                background: "linear-gradient(135deg, oklch(0.60 0.22 250), oklch(0.68 0.20 195))",
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <GraduationCap size={20} color="white" />
            </div>
            <div>
              <div className="font-display" style={{ fontSize: "10px", fontWeight: 700, color: "oklch(0.75 0.18 250)", letterSpacing: "0.05em", lineHeight: 1 }}>
                TEACHERS
              </div>
              <div className="font-display" style={{ fontSize: "12px", fontWeight: 800, color: "white", letterSpacing: "0.08em", lineHeight: 1.2 }}>
                AREsuite
              </div>
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div style={{ padding: "12px 16px", borderBottom: "1px solid oklch(0.18 0.022 250)" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
            {[
              { label: "Classes", value: classrooms.length },
              { label: "Students", value: totalStudents },
              { label: "Graded", value: gradedCount },
            ].map((s) => (
              <div key={s.label} style={{ textAlign: "center" }}>
                <div style={{ fontSize: "16px", fontWeight: 700, color: "oklch(0.75 0.18 250)" }} className="font-mono-custom">{s.value}</div>
                <div style={{ fontSize: "10px", color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Nav */}
        <nav style={{ padding: "12px 10px", flex: 1, overflowY: "auto" }}>
          <div style={{ marginBottom: "6px", padding: "0 6px 6px", fontSize: "9px", fontWeight: 700, color: "oklch(0.38 0.04 230)", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            Navigation
          </div>
          {navItems.map(({ path, label, icon: Icon }) => {
            const isActive = path === "/" ? location === "/" : location.startsWith(path);
            return (
              <Link key={path} href={path}>
                <div className={`nav-item ${isActive ? "active" : ""}`}>
                  <Icon size={16} />
                  <span>{label}</span>
                  {isActive && <ChevronRight size={12} style={{ marginLeft: "auto", opacity: 0.5 }} />}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div style={{ padding: "12px", borderTop: "1px solid oklch(0.18 0.022 250)" }}>
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {/* Avatar */}
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "linear-gradient(135deg, oklch(0.55 0.22 250), oklch(0.65 0.20 195))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {user.image
                  ? <img src={user.image} style={{ width: "32px", height: "32px", borderRadius: "50%", objectFit: "cover" }} />
                  : <User size={16} color="white" />
                }
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "12px", fontWeight: 600, color: "white", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
                <div style={{ fontSize: "10px", color: "oklch(0.55 0.10 250)", fontFamily: "var(--font-mono)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{user.role}</div>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                style={{ background: "none", border: "none", cursor: "pointer", color: "oklch(0.45 0.04 230)", padding: "4px", borderRadius: "4px", flexShrink: 0, display: "flex", alignItems: "center" }}
                onMouseEnter={(e) => (e.currentTarget.style.color = "oklch(0.70 0.15 15)")}
                onMouseLeave={(e) => (e.currentTarget.style.color = "oklch(0.45 0.04 230)")}
              >
                <LogOut size={14} />
              </button>
            </div>
          ) : (
            <div style={{ fontSize: "10px", color: "oklch(0.35 0.03 230)", textAlign: "center", fontFamily: "var(--font-mono)" }}>
              Not signed in
            </div>
          )}
        </div>
      </aside>

      {/* Mobile sidebar overlay */}
      {mobileOpen && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.8)", display: "flex" }}
          onClick={() => setMobileOpen(false)}
        >
          <aside
            style={{ width: "240px", background: "var(--sidebar)", borderRight: "1px solid oklch(0.20 0.022 250)", height: "100%", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "16px", borderBottom: "1px solid oklch(0.18 0.022 250)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span className="font-display" style={{ fontSize: "13px", fontWeight: 800, color: "white" }}>TeachersAREsuite</span>
              <button onClick={() => setMobileOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "white" }}>
                <X size={20} />
              </button>
            </div>
            <nav style={{ padding: "12px 10px" }}>
              {navItems.map(({ path, label, icon: Icon }) => {
                const isActive = path === "/" ? location === "/" : location.startsWith(path);
                return (
                  <Link key={path} href={path}>
                    <div className={`nav-item ${isActive ? "active" : ""}`} onClick={() => setMobileOpen(false)}>
                      <Icon size={16} />
                      <span>{label}</span>
                    </div>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Top bar */}
        <header
          style={{
            height: "56px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            padding: "0 20px",
            gap: "12px",
            flexShrink: 0,
            background: "oklch(0.095 0.016 250)",
          }}
        >
          <button
            className="md:hidden"
            style={{ background: "none", border: "none", cursor: "pointer", color: "white", padding: "4px" }}
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "12px", color: "oklch(0.45 0.04 230)", fontFamily: "var(--font-mono)" }}>
              {navItems.find((n) => (n.path === "/" ? location === "/" : location.startsWith(n.path)))?.label ?? "TeachersAREsuite"}
            </div>
          </div>
          <div
            style={{
              padding: "4px 12px",
              background: "oklch(0.15 0.03 250)",
              border: "1px solid oklch(0.25 0.05 250)",
              borderRadius: "20px",
              fontSize: "11px",
              color: "oklch(0.65 0.15 250)",
              fontFamily: "var(--font-mono)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "oklch(0.70 0.20 145)", display: "inline-block" }} />
            AI Engine Ready
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          <div className="page-enter">{children}</div>
        </main>
      </div>
    </div>
  );
}
