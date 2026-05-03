import { useEffect, useState } from "react";

import { ClipboardList, CheckCircle, Clock, AlertCircle, ChevronDown, ChevronUp, Send, Loader2 } from "lucide-react";

const TEAL = "oklch(0.65 0.18 185)";
const TEAL_BG = "oklch(0.18 0.08 185)";

interface GradedResponse {
  id: string;
  score: number | null;
  letterGrade: string | null;
  feedback: string | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  missingConcepts: string[] | null;
  status: "pending" | "graded" | "needs_review";
  responseText: string | null;
}

interface Assignment {
  id: string;
  title: string;
  description: string | null;
  question: string | null;
  type: string;
  status: "draft" | "active" | "closed";
  dueDate: string | null;
  createdAt: string;
  myResponse: GradedResponse | null;
}

interface Classroom {
  id: string;
  name: string;
}

function letterColor(letter: string | null) {
  if (!letter) return "oklch(0.55 0.04 230)";
  if (letter === "A") return "#10b981";
  if (letter === "B") return "#06b6d4";
  if (letter === "C") return "#f59e0b";
  if (letter === "D") return "#f97316";
  return "#f43f5e";
}

function scoreBarColor(score: number) {
  if (score >= 90) return "#10b981";
  if (score >= 75) return "#06b6d4";
  if (score >= 60) return "#f59e0b";
  return "#f43f5e";
}

function AssignmentCard({ asg, onSubmitted }: { asg: Assignment; onSubmitted: (id: string, resp: GradedResponse) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [pollInterval, setPollInterval] = useState<ReturnType<typeof setInterval> | null>(null);

  const response = asg.myResponse;
  const canSubmit = asg.status === "active" && !response;

  // Poll for grading result if pending
  useEffect(() => {
    if (response?.status === "pending" && !pollInterval) {
      const iv = setInterval(async () => {
        const r = await fetch(`/api/student/assignments/${asg.id}/response`, { credentials: "include" });
        const d = await r.json();
        if (d.data && d.data.status !== "pending") {
          onSubmitted(asg.id, d.data);
          clearInterval(iv);
          setPollInterval(null);
        }
      }, 3000);
      setPollInterval(iv);
      return () => clearInterval(iv);
    }
  }, [response?.status]);

  async function handleSubmit() {
    if (!answer.trim()) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const r = await fetch(`/api/student/assignments/${asg.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ answer }),
      });
      const d = await r.json();
      if (d.error) {
        setSubmitError(d.error);
      } else {
        // Inserted as pending — fetch the full response
        const r2 = await fetch(`/api/student/assignments/${asg.id}/response`, { credentials: "include" });
        const d2 = await r2.json();
        if (d2.data) onSubmitted(asg.id, d2.data);
        setExpanded(true);
      }
    } catch {
      setSubmitError("Submission failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        background: "oklch(0.11 0.02 230)",
        borderRadius: "12px",
        border: `1px solid ${response ? "oklch(0.22 0.06 185)" : "oklch(0.18 0.02 230)"}`,
        overflow: "hidden",
        transition: "all 0.15s",
      }}
    >
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          gap: "14px",
          padding: "16px 20px",
          background: "transparent",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        {/* Status icon */}
        <div
          style={{
            width: "36px",
            height: "36px",
            borderRadius: "8px",
            background: response?.status === "graded" ? "oklch(0.20 0.08 145)" : response?.status === "pending" ? TEAL_BG : "oklch(0.16 0.02 230)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {response?.status === "graded" ? (
            <CheckCircle size={16} color="#10b981" />
          ) : response?.status === "pending" ? (
            <Loader2 size={16} color={TEAL} style={{ animation: "spin 1s linear infinite" }} />
          ) : asg.status === "active" ? (
            <ClipboardList size={16} color="oklch(0.50 0.04 230)" />
          ) : (
            <Clock size={16} color="oklch(0.45 0.04 230)" />
          )}
        </div>

        {/* Title + meta */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: "14px", fontWeight: 600, color: "white", marginBottom: "3px" }}>{asg.title}</div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", fontSize: "11px", color: "oklch(0.48 0.04 230)" }}>
            <span style={{
              padding: "1px 8px",
              borderRadius: "100px",
              background: asg.status === "active" ? "oklch(0.22 0.08 185)" : "oklch(0.16 0.02 230)",
              color: asg.status === "active" ? TEAL : "oklch(0.48 0.04 230)",
              fontWeight: 500,
            }}>
              {asg.status === "active" ? "Active" : asg.status === "closed" ? "Closed" : "Draft"}
            </span>
            {asg.dueDate && <span>Due {new Date(asg.dueDate).toLocaleDateString()}</span>}
            {response?.status === "pending" && <span style={{ color: TEAL }}>Grading in progress…</span>}
            {response?.status === "graded" && response.score != null && (
              <span style={{ color: scoreBarColor(response.score), fontWeight: 600 }}>
                {response.score}/100 · {response.letterGrade}
              </span>
            )}
            {response?.status === "needs_review" && <span style={{ color: "#f59e0b" }}>Needs review</span>}
          </div>
        </div>

        {expanded ? <ChevronUp size={16} color="oklch(0.45 0.04 230)" /> : <ChevronDown size={16} color="oklch(0.45 0.04 230)" />}
      </button>

      {/* Expanded content */}
      {expanded && (
        <div style={{ padding: "0 20px 20px", borderTop: "1px solid oklch(0.18 0.02 230)" }}>
          {/* Question / Description */}
          {(asg.question || asg.description) && (
            <div style={{ marginTop: "16px" }}>
              <div style={{ fontSize: "11px", fontWeight: 600, color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                Question
              </div>
              <div style={{ fontSize: "13px", color: "oklch(0.75 0.04 230)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
                {asg.question || asg.description}
              </div>
            </div>
          )}

          {/* Submission form */}
          {canSubmit && (
            <div style={{ marginTop: "20px" }}>
              <div style={{ fontSize: "11px", fontWeight: 600, color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                Your Answer
              </div>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Write your answer here…"
                rows={5}
                style={{
                  width: "100%",
                  padding: "12px 14px",
                  background: "oklch(0.09 0.02 230)",
                  border: "1px solid oklch(0.22 0.04 230)",
                  borderRadius: "8px",
                  color: "white",
                  fontSize: "13px",
                  lineHeight: 1.6,
                  resize: "vertical",
                  outline: "none",
                  fontFamily: "inherit",
                  boxSizing: "border-box",
                }}
                onFocus={(e) => { e.target.style.borderColor = TEAL; }}
                onBlur={(e) => { e.target.style.borderColor = "oklch(0.22 0.04 230)"; }}
              />
              {submitError && (
                <div style={{ marginTop: "8px", fontSize: "12px", color: "#f87171", display: "flex", alignItems: "center", gap: "6px" }}>
                  <AlertCircle size={13} />
                  {submitError}
                </div>
              )}
              <button
                onClick={handleSubmit}
                disabled={submitting || !answer.trim()}
                style={{
                  marginTop: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 20px",
                  background: submitting || !answer.trim() ? "oklch(0.22 0.04 230)" : `linear-gradient(135deg, ${TEAL}, oklch(0.55 0.22 200))`,
                  border: "none",
                  borderRadius: "8px",
                  color: "white",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: submitting || !answer.trim() ? "not-allowed" : "pointer",
                  transition: "all 0.15s",
                }}
              >
                {submitting ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Send size={14} />}
                {submitting ? "Submitting…" : "Submit Answer"}
              </button>
            </div>
          )}

          {/* Show submitted answer */}
          {response && (
            <div style={{ marginTop: "16px" }}>
              <div style={{ fontSize: "11px", fontWeight: 600, color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>
                Your Submission
              </div>
              <div style={{
                padding: "12px 14px",
                background: "oklch(0.09 0.02 230)",
                borderRadius: "8px",
                border: "1px solid oklch(0.18 0.02 230)",
                fontSize: "13px",
                color: "oklch(0.70 0.04 230)",
                lineHeight: 1.6,
                whiteSpace: "pre-wrap",
              }}>
                {response.responseText || "(no text saved)"}
              </div>
            </div>
          )}

          {/* Pending state */}
          {response?.status === "pending" && (
            <div
              style={{
                marginTop: "16px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px 16px",
                background: TEAL_BG,
                borderRadius: "10px",
                border: `1px solid oklch(0.28 0.10 185)`,
              }}
            >
              <Loader2 size={18} color={TEAL} style={{ animation: "spin 1s linear infinite", flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: "13px", fontWeight: 600, color: TEAL }}>Grading in progress…</div>
                <div style={{ fontSize: "12px", color: "oklch(0.55 0.06 185)", marginTop: "2px" }}>
                  AI is reviewing your answer. This usually takes under 30 seconds.
                </div>
              </div>
            </div>
          )}

          {/* Graded result */}
          {response?.status === "graded" && (
            <div style={{ marginTop: "16px" }}>
              {/* Score banner */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "16px",
                  padding: "16px 20px",
                  background: "oklch(0.13 0.03 185)",
                  borderRadius: "10px",
                  border: "1px solid oklch(0.22 0.08 185)",
                  marginBottom: "16px",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: "36px",
                      fontWeight: 800,
                      color: letterColor(response.letterGrade),
                      fontFamily: "var(--font-display)",
                      lineHeight: 1,
                    }}
                  >
                    {response.letterGrade ?? "—"}
                  </div>
                  <div style={{ fontSize: "10px", color: "oklch(0.45 0.04 230)", marginTop: "2px" }}>Grade</div>
                </div>
                <div style={{ width: "1px", height: "40px", background: "oklch(0.22 0.04 230)" }} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ fontSize: "12px", color: "oklch(0.55 0.04 230)" }}>Score</span>
                    <span style={{ fontSize: "14px", fontWeight: 700, color: scoreBarColor(response.score ?? 0) }}>
                      {response.score ?? 0} / 100
                    </span>
                  </div>
                  <div style={{ height: "6px", background: "oklch(0.18 0.02 230)", borderRadius: "3px", overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${response.score ?? 0}%`,
                        background: scoreBarColor(response.score ?? 0),
                        borderRadius: "3px",
                        transition: "width 0.6s ease",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Feedback */}
              {response.feedback && (
                <div style={{ marginBottom: "14px" }}>
                  <div style={{ fontSize: "11px", fontWeight: 600, color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "6px" }}>
                    Feedback
                  </div>
                  <p style={{ fontSize: "13px", color: "oklch(0.72 0.04 230)", lineHeight: 1.6, margin: 0 }}>{response.feedback}</p>
                </div>
              )}

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                {response.strengths && response.strengths.length > 0 && (
                  <div style={{ padding: "12px 14px", background: "oklch(0.14 0.04 145)", borderRadius: "8px", border: "1px solid oklch(0.22 0.08 145)" }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#10b981", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Strengths
                    </div>
                    <ul style={{ margin: 0, padding: "0 0 0 14px", fontSize: "12px", color: "oklch(0.65 0.04 230)", lineHeight: 1.7 }}>
                      {response.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
                {response.weaknesses && response.weaknesses.length > 0 && (
                  <div style={{ padding: "12px 14px", background: "oklch(0.14 0.04 25)", borderRadius: "8px", border: "1px solid oklch(0.22 0.08 25)" }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#f59e0b", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Areas to Improve
                    </div>
                    <ul style={{ margin: 0, padding: "0 0 0 14px", fontSize: "12px", color: "oklch(0.65 0.04 230)", lineHeight: 1.7 }}>
                      {response.weaknesses.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
                {response.missingConcepts && response.missingConcepts.length > 0 && (
                  <div style={{ padding: "12px 14px", background: "oklch(0.13 0.03 260)", borderRadius: "8px", border: "1px solid oklch(0.20 0.06 260)" }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#818cf8", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Missing Concepts
                    </div>
                    <ul style={{ margin: 0, padding: "0 0 0 14px", fontSize: "12px", color: "oklch(0.65 0.04 230)", lineHeight: 1.7 }}>
                      {response.missingConcepts.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Needs review */}
          {response?.status === "needs_review" && (
            <div style={{ marginTop: "16px", padding: "14px 16px", background: "oklch(0.16 0.06 50)", borderRadius: "10px", border: "1px solid oklch(0.28 0.10 50)", color: "#f59e0b", fontSize: "13px" }}>
              <div style={{ fontWeight: 600, marginBottom: "4px" }}>Awaiting manual review</div>
              <div style={{ fontSize: "12px", color: "oklch(0.65 0.06 60)" }}>Your teacher will review and grade this submission.</div>
            </div>
          )}

          {/* Closed, not submitted */}
          {asg.status === "closed" && !response && (
            <div style={{ marginTop: "16px", padding: "12px 16px", background: "oklch(0.13 0.02 230)", borderRadius: "8px", border: "1px solid oklch(0.18 0.02 230)", color: "oklch(0.50 0.04 230)", fontSize: "13px" }}>
              This assignment is closed. No submission was recorded.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function StudentAssignments() {
  const classroomFilter = typeof window !== "undefined"
    ? new URLSearchParams(window.location.search).get("classroom")
    : null;

  const [classrooms, setClassrooms] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedClassroom, setSelectedClassroom] = useState(classroomFilter ?? "");
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load classrooms
  useEffect(() => {
    fetch("/api/student/classrooms", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        const list = d.data ?? [];
        setClassrooms(list);
        if (!selectedClassroom && list.length > 0) setSelectedClassroom(list[0].id);
      });
  }, []);

  // Load assignments when classroom changes
  useEffect(() => {
    if (!selectedClassroom) return;
    setLoading(true);
    setError("");
    fetch(`/api/student/classrooms/${selectedClassroom}/assignments`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setAssignments(d.data ?? []);
      })
      .catch(() => setError("Failed to load assignments"))
      .finally(() => setLoading(false));
  }, [selectedClassroom]);

  function handleSubmitted(assignmentId: string, resp: GradedResponse) {
    setAssignments((prev) =>
      prev.map((a) => a.id === assignmentId ? { ...a, myResponse: resp } : a)
    );
  }

  const active = assignments.filter((a) => a.status === "active");
  const closed = assignments.filter((a) => a.status !== "active");

  return (
    <div style={{ maxWidth: "800px" }}>
      <div style={{ marginBottom: "24px" }}>
        <h1 className="font-display" style={{ fontSize: "22px", fontWeight: 800, color: "white", letterSpacing: "0.04em", marginBottom: "4px" }}>
          ASSIGNMENTS
        </h1>
        <p style={{ fontSize: "13px", color: "oklch(0.55 0.04 230)" }}>Submit and view your graded work</p>
      </div>

      {/* Classroom selector */}
      {classrooms.length > 1 && (
        <div style={{ marginBottom: "20px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {classrooms.map((cls) => (
            <button
              key={cls.id}
              onClick={() => setSelectedClassroom(cls.id)}
              style={{
                padding: "6px 14px",
                borderRadius: "100px",
                border: `1px solid ${selectedClassroom === cls.id ? "oklch(0.40 0.12 185)" : "oklch(0.22 0.02 230)"}`,
                background: selectedClassroom === cls.id ? "oklch(0.20 0.08 185)" : "transparent",
                color: selectedClassroom === cls.id ? TEAL : "oklch(0.55 0.04 230)",
                fontSize: "12px",
                fontWeight: 500,
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {cls.name}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ height: "72px", borderRadius: "10px", background: "oklch(0.12 0.02 230)", animation: "pulse 1.5s infinite" }} />
          ))}
        </div>
      )}

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px 16px", background: "oklch(0.18 0.06 15)", borderRadius: "10px", border: "1px solid oklch(0.30 0.12 15)", color: "#f87171", fontSize: "13px" }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {!loading && !error && selectedClassroom && assignments.length === 0 && (
        <div style={{ textAlign: "center", padding: "50px 24px", background: "oklch(0.11 0.02 230)", borderRadius: "12px", border: "1px solid oklch(0.17 0.02 230)" }}>
          <ClipboardList size={36} color="oklch(0.35 0.04 230)" style={{ margin: "0 auto 12px" }} />
          <div style={{ fontSize: "14px", color: "oklch(0.50 0.04 230)" }}>No assignments yet</div>
        </div>
      )}

      {!loading && active.length > 0 && (
        <div style={{ marginBottom: "24px" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: TEAL, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
            Active ({active.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {active.map((a) => (
              <AssignmentCard key={a.id} asg={a} onSubmitted={handleSubmitted} />
            ))}
          </div>
        </div>
      )}

      {!loading && closed.length > 0 && (
        <div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
            Past ({closed.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {closed.map((a) => (
              <AssignmentCard key={a.id} asg={a} onSubmitted={handleSubmitted} />
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
      `}</style>
    </div>
  );
}
