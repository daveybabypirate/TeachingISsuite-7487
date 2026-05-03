import { useEffect, useState } from "react";
import { Link } from "wouter";
import { BookOpen, Users, ChevronRight, GraduationCap, AlertCircle } from "lucide-react";

const TEAL = "oklch(0.65 0.18 185)";

interface Classroom {
  id: string;
  name: string;
  subject: string | null;
  grade: string | null;
  teacherName: string;
}

export default function StudentClasses() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/student/classrooms", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setClassrooms(d.data ?? []);
      })
      .catch(() => setError("Failed to load classrooms"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ maxWidth: "800px" }}>
      <div style={{ marginBottom: "28px" }}>
        <h1 className="font-display" style={{ fontSize: "22px", fontWeight: 800, color: "white", letterSpacing: "0.04em", marginBottom: "4px" }}>
          MY CLASSES
        </h1>
        <p style={{ fontSize: "13px", color: "oklch(0.55 0.04 230)" }}>
          Your enrolled classrooms
        </p>
      </div>

      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ height: "80px", borderRadius: "10px", background: "oklch(0.14 0.02 230)", animation: "pulse 1.5s infinite" }} />
          ))}
        </div>
      )}

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px 16px", background: "oklch(0.18 0.06 15)", borderRadius: "10px", border: "1px solid oklch(0.30 0.12 15)", color: "#f87171", fontSize: "13px" }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {!loading && !error && classrooms.length === 0 && (
        <div
          style={{
            textAlign: "center",
            padding: "60px 24px",
            background: "oklch(0.12 0.02 230)",
            borderRadius: "12px",
            border: "1px solid oklch(0.18 0.02 230)",
          }}
        >
          <GraduationCap size={40} color="oklch(0.35 0.04 230)" style={{ margin: "0 auto 16px" }} />
          <div style={{ fontSize: "15px", fontWeight: 600, color: "oklch(0.55 0.04 230)", marginBottom: "6px" }}>No classrooms yet</div>
          <div style={{ fontSize: "13px", color: "oklch(0.40 0.03 230)" }}>
            Ask your teacher for a join link to enroll in a class.
          </div>
        </div>
      )}

      {!loading && classrooms.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {classrooms.map((cls) => (
            <Link key={cls.id} href={`/student/assignments?classroom=${cls.id}`}>
              <a
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  padding: "16px 20px",
                  background: "oklch(0.12 0.02 230)",
                  borderRadius: "10px",
                  border: "1px solid oklch(0.18 0.02 230)",
                  textDecoration: "none",
                  transition: "all 0.15s",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.border = `1px solid oklch(0.30 0.10 185)`;
                  (e.currentTarget as HTMLAnchorElement).style.background = "oklch(0.14 0.04 185)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.border = "1px solid oklch(0.18 0.02 230)";
                  (e.currentTarget as HTMLAnchorElement).style.background = "oklch(0.12 0.02 230)";
                }}
              >
                {/* Icon */}
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "10px",
                    background: "oklch(0.18 0.08 185)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <BookOpen size={18} color={TEAL} />
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "15px", fontWeight: 600, color: "white", marginBottom: "3px" }}>
                    {cls.name}
                  </div>
                  <div style={{ display: "flex", gap: "12px", fontSize: "12px", color: "oklch(0.50 0.04 230)" }}>
                    {cls.subject && <span>{cls.subject}</span>}
                    {cls.grade && <span>Grade {cls.grade}</span>}
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Users size={11} />
                      {cls.teacherName}
                    </span>
                  </div>
                </div>

                <ChevronRight size={16} color="oklch(0.40 0.04 230)" />
              </a>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
