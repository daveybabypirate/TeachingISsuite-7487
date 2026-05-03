import { useState, useRef } from "react";
import { useStore } from "../store";
import type { GradedResponse } from "../store";
import { parseBulkAnswers } from "../lib/grading";
import { Upload, Zap, CheckCircle2, AlertTriangle, Save, Edit3, X, Brain, RefreshCw } from "lucide-react";
import { Gradebadge, ScoreBar } from "../components/ui/GradeBadge";

type Step = "select" | "parse" | "grade" | "review" | "saved";

// NDJSON event types from the server
interface GradeEvent {
  type: "start" | "result" | "error" | "done";
  total?: number;
  completed?: number;
  result?: {
    id: string;
    studentId: string;
    studentName: string;
    responseText: string | null;
    score: number;
    letterGrade: string;
    feedback: string;
    strengths: string[];
    weaknesses: string[];
    missingConcepts: string[];
    aiGraded: true;
  };
  // error event
  studentId?: string;
  studentName?: string;
  error?: string;
}

// Local representation during review
interface ReviewRow extends GradedResponse {
  needsReview?: boolean; // true = AI failed, needs manual score
  aiError?: string;
  rawAnswer?: string;
}

function scoreToLetter(s: number) {
  return s >= 90 ? "A" : s >= 80 ? "B" : s >= 70 ? "C" : s >= 60 ? "D" : "F";
}

export default function ImportGrade() {
  const classrooms = useStore((s) => s.classrooms);
  const assignments = useStore((s) => s.assignments);
  const saveGradedResponses = useStore((s) => s.saveGradedResponses);

  const [step, setStep] = useState<Step>("select");
  const [selectedClassroomId, setSelectedClassroomId] = useState("");
  const [selectedAssignmentId, setSelectedAssignmentId] = useState("");
  const [bulkText, setBulkText] = useState("");

  const [parsed, setParsed] = useState<{
    matched: Array<{ student: { id: string; name: string }; answer: string }>;
    unmatched: Array<{ name: string; answer: string }>;
  } | null>(null);

  // Grading progress state
  const [gradingTotal, setGradingTotal] = useState(0);
  const [gradingDone, setGradingDone] = useState(0);
  const [gradingLog, setGradingLog] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editScore, setEditScore] = useState("");
  const [editFeedback, setEditFeedback] = useState("");

  const selectedClassroom = classrooms.find((c) => c.id === selectedClassroomId);
  const classroomAssignments = assignments.filter(
    (a) => a.classroomId === selectedClassroomId && a.status !== "graded"
  );
  const selectedAssignment = assignments.find((a) => a.id === selectedAssignmentId);

  const avg = rows.filter((r) => !r.needsReview).length
    ? Math.round(rows.filter((r) => !r.needsReview).reduce((a, r) => a + r.score, 0) / rows.filter((r) => !r.needsReview).length)
    : 0;

  function handleParse() {
    if (!selectedClassroom || !bulkText.trim()) return;
    const result = parseBulkAnswers(bulkText, selectedClassroom.students);
    setParsed(result);
    setStep("parse");
  }

  async function handleGrade() {
    if (!parsed || !selectedAssignment) return;
    setStep("grade");
    setGradingTotal(parsed.matched.length);
    setGradingDone(0);
    setGradingLog([]);
    setRows([]);

    abortRef.current = new AbortController();

    const body = {
      question: selectedAssignment.question,
      answerKey: selectedAssignment.answerKey,
      rubric: selectedAssignment.rubric,
      responses: parsed.matched.map((item) => ({
        studentId: item.student.id,
        studentName: item.student.name,
        rawAnswer: item.answer,
      })),
    };

    try {
      const res = await fetch(`/api/assignments/${selectedAssignment.id}/grade-bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Server error ${res.status}: ${text}`);
      }

      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const accumulated: ReviewRow[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event: GradeEvent = JSON.parse(line);

            if (event.type === "start") {
              setGradingTotal(event.total ?? parsed.matched.length);
            } else if (event.type === "result" && event.result) {
              const r = event.result;
              const matchedItem = parsed.matched.find((m) => m.student.id === r.studentId);
              const row: ReviewRow = {
                studentId: r.studentId,
                studentName: r.studentName,
                answer: r.responseText ?? matchedItem?.answer ?? "",
                score: r.score,
                letterGrade: r.letterGrade,
                feedback: r.feedback,
                strengths: r.strengths,
                weaknesses: r.weaknesses,
                missingConcepts: r.missingConcepts,
                needsReview: false,
                rawAnswer: matchedItem?.answer,
              };
              accumulated.push(row);
              setRows([...accumulated].sort((a, b) => b.score - a.score));
              setGradingDone(event.completed ?? accumulated.length);
              setGradingLog((l) => [...l, `✓ ${r.studentName} — ${r.score}% (${r.letterGrade})`]);
            } else if (event.type === "error") {
              const matchedItem = parsed.matched.find((m) => m.student.id === event.studentId);
              const row: ReviewRow = {
                studentId: event.studentId ?? "",
                studentName: event.studentName ?? "Unknown",
                answer: matchedItem?.answer ?? "",
                score: 0,
                letterGrade: "F",
                feedback: "",
                strengths: [],
                weaknesses: [],
                missingConcepts: [],
                needsReview: true,
                aiError: event.error,
                rawAnswer: matchedItem?.answer,
              };
              accumulated.push(row);
              setRows([...accumulated].sort((a, b) => b.score - a.score));
              setGradingDone(event.completed ?? accumulated.length);
              setGradingLog((l) => [...l, `⚠ ${event.studentName} — needs review`]);
            } else if (event.type === "done") {
              setGradingDone(event.total ?? accumulated.length);
            }
          } catch {
            // skip malformed line
          }
        }
      }

      setStep("review");
    } catch (e: any) {
      if (e?.name === "AbortError") {
        setGradingLog((l) => [...l, "⚠ Grading cancelled"]);
      } else {
        setGradingLog((l) => [...l, `✗ Error: ${e?.message ?? "Unknown error"}`]);
      }
      // Still go to review with whatever we have
      setStep("review");
    }
  }

  function handleSave() {
    // Save only non-needsReview rows (or all if manually scored)
    const toSave = rows.filter((r) => !r.needsReview || (r.needsReview && r.score > 0));
    saveGradedResponses(selectedAssignmentId, toSave);
    setStep("saved");
  }

  function startEdit(studentId: string) {
    const r = rows.find((r) => r.studentId === studentId);
    if (!r) return;
    setEditingId(studentId);
    setEditScore(String(r.score));
    setEditFeedback(r.feedback);
  }

  function saveEdit(studentId: string) {
    const score = Math.max(0, Math.min(100, parseInt(editScore) || 0));
    setRows((prev) =>
      prev.map((r) =>
        r.studentId === studentId
          ? { ...r, score, letterGrade: scoreToLetter(score), feedback: editFeedback, manuallyAdjusted: true, needsReview: false }
          : r
      )
    );
    setEditingId(null);
  }

  function resetAll() {
    setStep("select");
    setSelectedClassroomId("");
    setSelectedAssignmentId("");
    setBulkText("");
    setParsed(null);
    setRows([]);
    setGradingDone(0);
    setGradingTotal(0);
    setGradingLog([]);
  }

  const sampleText = selectedClassroom
    ? selectedClassroom.students
        .slice(0, 3)
        .map((s) => `${s.name}:\nSample answer text for ${s.name} goes here.`)
        .join("\n\n")
    : "";

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom: "24px" }}>
        <h1 className="font-display gradient-text" style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "0.04em", marginBottom: "4px" }}>
          IMPORT & GRADE
        </h1>
        <p style={{ color: "oklch(0.50 0.04 230)", fontSize: "14px" }}>
          Paste bulk student answers · Auto-parse · AI grade all responses
        </p>
      </div>

      {/* Step indicator */}
      <div style={{ display: "flex", gap: "0", marginBottom: "28px", background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", overflow: "hidden" }}>
        {[
          { key: "select", label: "01 · Select", desc: "Classroom & Assignment" },
          { key: "parse", label: "02 · Parse", desc: "Review answers" },
          { key: "grade", label: "03 · Grade", desc: "AI scoring" },
          { key: "review", label: "04 · Review", desc: "Adjust & save" },
        ].map((s, i) => {
          const steps = ["select", "parse", "grade", "review", "saved"];
          const currentIdx = steps.indexOf(step);
          const stepIdx = steps.indexOf(s.key);
          const isDone = currentIdx > stepIdx;
          const isCurrent = currentIdx === stepIdx;
          return (
            <div key={s.key} style={{ flex: 1, padding: "12px 16px", background: isCurrent ? "oklch(0.15 0.04 250)" : isDone ? "oklch(0.13 0.03 145)" : "transparent", borderRight: i < 3 ? "1px solid var(--border)" : undefined, borderBottom: isCurrent ? "2px solid oklch(0.60 0.22 250)" : isDone ? "2px solid oklch(0.60 0.20 145)" : "2px solid transparent" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: isCurrent ? "oklch(0.70 0.18 250)" : isDone ? "oklch(0.65 0.18 145)" : "oklch(0.40 0.04 230)", fontFamily: "var(--font-mono)", marginBottom: "2px" }}>
                {isDone ? "✓ " : ""}{s.label}
              </div>
              <div style={{ fontSize: "11px", color: isCurrent ? "oklch(0.60 0.08 230)" : "oklch(0.38 0.04 230)" }}>{s.desc}</div>
            </div>
          );
        })}
      </div>

      {/* ── Step 1: Select + paste ───────────────────────────────────────── */}
      {(step === "select" || step === "saved") && (
        <div>
          {step === "saved" && (
            <div style={{ marginBottom: "20px", padding: "16px 20px", background: "oklch(0.13 0.05 145)", border: "1px solid oklch(0.30 0.10 145)", borderRadius: "10px", display: "flex", alignItems: "center", gap: "12px" }}>
              <CheckCircle2 size={20} color="oklch(0.68 0.20 145)" />
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: "oklch(0.70 0.20 145)", marginBottom: "2px" }}>
                  {rows.filter((r) => !r.needsReview || r.score > 0).length} responses saved!
                </div>
                <div style={{ fontSize: "12px", color: "oklch(0.55 0.10 145)" }}>
                  Class average: {avg}% · View full results in Assignments or Insights
                </div>
              </div>
              <button onClick={resetAll} style={{ marginLeft: "auto", padding: "6px 14px", background: "oklch(0.20 0.05 145)", border: "1px solid oklch(0.35 0.10 145)", borderRadius: "6px", color: "oklch(0.70 0.20 145)", fontSize: "12px", cursor: "pointer" }}>
                Grade Another
              </button>
            </div>
          )}

          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px", marginBottom: "20px" }}>
            <h2 style={{ fontSize: "14px", fontWeight: 700, color: "oklch(0.80 0.06 230)", marginBottom: "16px" }}>Step 1 — Select Classroom & Assignment</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "14px" }}>
              <div>
                <label style={labelStyle}>Classroom</label>
                <select value={selectedClassroomId} onChange={(e) => { setSelectedClassroomId(e.target.value); setSelectedAssignmentId(""); }} style={selectStyle}>
                  <option value="">Select classroom...</option>
                  {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Assignment</label>
                <select value={selectedAssignmentId} onChange={(e) => setSelectedAssignmentId(e.target.value)} style={{ ...selectStyle, opacity: !selectedClassroomId ? 0.5 : 1 }} disabled={!selectedClassroomId}>
                  <option value="">Select assignment...</option>
                  {classroomAssignments.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                </select>
                {selectedClassroomId && classroomAssignments.length === 0 && (
                  <p style={{ fontSize: "11px", color: "oklch(0.60 0.18 60)", marginTop: "4px" }}>No active assignments — all already graded.</p>
                )}
              </div>
            </div>
            {selectedAssignment && (
              <div style={{ padding: "12px 14px", background: "oklch(0.12 0.03 250)", border: "1px solid oklch(0.22 0.05 250)", borderRadius: "8px" }}>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "oklch(0.55 0.10 250)", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "6px" }}>Assignment Preview</div>
                <div style={{ fontSize: "13px", color: "oklch(0.75 0.04 230)", marginBottom: "8px" }}>{selectedAssignment.question}</div>
                {selectedAssignment.answerKey && (
                  <details style={{ cursor: "pointer" }}>
                    <summary style={{ fontSize: "11px", color: "oklch(0.50 0.06 250)", userSelect: "none" }}>View Answer Key</summary>
                    <pre style={{ fontFamily: "var(--font-mono)", fontSize: "11px", color: "oklch(0.58 0.04 230)", whiteSpace: "pre-wrap", marginTop: "6px", lineHeight: 1.6 }}>{selectedAssignment.answerKey}</pre>
                  </details>
                )}
              </div>
            )}
          </div>

          <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
              <div>
                <h2 style={{ fontSize: "14px", fontWeight: 700, color: "oklch(0.80 0.06 230)", marginBottom: "4px" }}>Step 2 — Paste Student Answers</h2>
                <p style={{ fontSize: "12px", color: "oklch(0.48 0.04 230)" }}>
                  Format: <code style={{ fontFamily: "var(--font-mono)", background: "oklch(0.14 0.02 250)", padding: "1px 5px", borderRadius: "3px" }}>Student Name:</code> on one line, answer below.
                </p>
              </div>
              {selectedClassroom && (
                <button onClick={() => setBulkText(sampleText)} style={{ fontSize: "11px", color: "oklch(0.60 0.16 195)", background: "oklch(0.13 0.04 195)", border: "1px solid oklch(0.25 0.08 195)", padding: "5px 10px", borderRadius: "5px", cursor: "pointer" }}>
                  Load Sample
                </button>
              )}
            </div>
            <div style={{ marginBottom: "8px", padding: "10px 14px", background: "oklch(0.12 0.03 250)", border: "1px solid oklch(0.20 0.04 250)", borderRadius: "6px", fontSize: "12px", color: "oklch(0.58 0.08 250)", fontFamily: "var(--font-mono)" }}>
              <div>Aaliyah Johnson:</div>
              <div style={{ color: "oklch(0.50 0.04 230)", paddingLeft: "16px" }}>Mitosis is used in skin cells because...</div>
              <div style={{ marginTop: "4px" }}>Brandon Lee:</div>
              <div style={{ color: "oklch(0.50 0.04 230)", paddingLeft: "16px" }}>Skin cells divide to...</div>
            </div>
            <textarea
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={"Paste all student answers here...\n\nAaliyah Johnson:\nSkin cells use mitosis...\n\nBrandon Lee:\nMitosis keeps the chromosome number..."}
              rows={12}
              style={{ ...textareaStyle, width: "100%" }}
            />
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px" }}>
              <button onClick={handleParse} disabled={!selectedClassroomId || !selectedAssignmentId || !bulkText.trim()} style={{ ...primaryBtnStyle, opacity: (!selectedClassroomId || !selectedAssignmentId || !bulkText.trim()) ? 0.5 : 1, display: "flex", alignItems: "center", gap: "6px" }}>
                <Upload size={14} /> Parse Answers
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Step 2: Review parsed ────────────────────────────────────────── */}
      {step === "parse" && parsed && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
            <div style={{ background: "var(--card)", border: "1px solid oklch(0.25 0.08 145)", borderRadius: "10px", padding: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                <CheckCircle2 size={16} color="oklch(0.68 0.20 145)" />
                <h3 style={{ fontSize: "13px", fontWeight: 700, color: "oklch(0.68 0.20 145)" }}>Matched — {parsed.matched.length} students</h3>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "320px", overflowY: "auto" }}>
                {parsed.matched.map((item) => (
                  <div key={item.student.id} style={{ padding: "10px 12px", background: "oklch(0.11 0.018 250)", border: "1px solid oklch(0.20 0.03 250)", borderRadius: "6px" }}>
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "oklch(0.80 0.04 230)", marginBottom: "4px" }}>{item.student.name}</div>
                    <div style={{ fontSize: "11px", color: "oklch(0.52 0.04 230)", fontFamily: "var(--font-mono)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{item.answer}</div>
                  </div>
                ))}
                {parsed.matched.length === 0 && <div style={{ fontSize: "13px", color: "oklch(0.45 0.04 230)", textAlign: "center", padding: "20px" }}>No matches found</div>}
              </div>
            </div>
            <div style={{ background: "var(--card)", border: `1px solid ${parsed.unmatched.length > 0 ? "oklch(0.30 0.12 60)" : "var(--border)"}`, borderRadius: "10px", padding: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                <AlertTriangle size={16} color={parsed.unmatched.length > 0 ? "oklch(0.75 0.18 60)" : "oklch(0.45 0.04 230)"} />
                <h3 style={{ fontSize: "13px", fontWeight: 700, color: parsed.unmatched.length > 0 ? "oklch(0.75 0.18 60)" : "oklch(0.45 0.04 230)" }}>Unmatched — {parsed.unmatched.length}</h3>
              </div>
              {parsed.unmatched.length === 0 ? (
                <div style={{ textAlign: "center", padding: "30px 20px", color: "oklch(0.45 0.04 230)", fontSize: "13px" }}>All responses matched! ✓</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", maxHeight: "320px", overflowY: "auto" }}>
                  {parsed.unmatched.map((item, i) => (
                    <div key={i} style={{ padding: "10px 12px", background: "oklch(0.13 0.04 60 / 0.3)", border: "1px solid oklch(0.25 0.08 60)", borderRadius: "6px" }}>
                      <div style={{ fontSize: "12px", fontWeight: 700, color: "oklch(0.75 0.16 60)", marginBottom: "4px" }}>{item.name} <span style={{ fontWeight: 400, color: "oklch(0.52 0.08 60)" }}>(not in roster)</span></div>
                      <div style={{ fontSize: "11px", color: "oklch(0.50 0.04 230)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{item.answer}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: "10px", justifyContent: "space-between" }}>
            <button onClick={() => setStep("select")} style={cancelBtnStyle}>← Back</button>
            <button onClick={handleGrade} disabled={parsed.matched.length === 0} style={{ ...primaryBtnStyle, opacity: parsed.matched.length === 0 ? 0.5 : 1, display: "flex", alignItems: "center", gap: "6px" }}>
              <Brain size={14} /> AI Grade {parsed.matched.length} Responses
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Live grading progress ────────────────────────────────── */}
      {step === "grade" && (
        <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", padding: "32px 24px" }}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <Brain size={40} color="oklch(0.68 0.20 195)" style={{ margin: "0 auto 14px", display: "block" }} />
            <h2 style={{ fontSize: "16px", fontWeight: 700, color: "oklch(0.80 0.06 230)", marginBottom: "6px" }}>
              AI Grading in Progress
            </h2>
            <div style={{ fontSize: "28px", fontWeight: 800, fontFamily: "var(--font-display)", color: "oklch(0.70 0.20 195)", letterSpacing: "0.06em", margin: "8px 0" }}>
              {gradingDone} <span style={{ fontSize: "16px", color: "oklch(0.50 0.06 230)", fontWeight: 500 }}>of</span> {gradingTotal}
            </div>
            <p style={{ color: "oklch(0.48 0.04 230)", fontSize: "13px" }}>
              Grading responses with Claude claude-sonnet-4 · Up to 5 concurrent
            </p>
          </div>

          {/* Progress bar */}
          <div style={{ maxWidth: "480px", margin: "0 auto 20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "12px", color: "oklch(0.55 0.04 230)" }}>
              <span>Analyzing & scoring...</span>
              <span className="font-mono-custom">{gradingTotal > 0 ? Math.round((gradingDone / gradingTotal) * 100) : 0}%</span>
            </div>
            <div style={{ height: "8px", background: "oklch(0.18 0.02 250)", borderRadius: "4px", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${gradingTotal > 0 ? (gradingDone / gradingTotal) * 100 : 0}%`, background: "linear-gradient(90deg, oklch(0.60 0.22 250), oklch(0.68 0.20 195))", borderRadius: "4px", transition: "width 0.4s ease" }} />
            </div>
          </div>

          {/* Live log */}
          <div style={{ maxWidth: "480px", margin: "0 auto", maxHeight: "180px", overflowY: "auto", background: "oklch(0.09 0.012 250)", border: "1px solid oklch(0.18 0.02 250)", borderRadius: "8px", padding: "12px" }}>
            {gradingLog.length === 0 && (
              <div style={{ fontSize: "12px", color: "oklch(0.40 0.04 230)", fontFamily: "var(--font-mono)" }}>Waiting for results...</div>
            )}
            {gradingLog.map((line, i) => (
              <div key={i} style={{ fontSize: "12px", fontFamily: "var(--font-mono)", color: line.startsWith("✓") ? "oklch(0.65 0.18 145)" : line.startsWith("⚠") ? "oklch(0.72 0.18 60)" : "oklch(0.60 0.15 15)", lineHeight: 1.8 }}>
                {line}
              </div>
            ))}
          </div>

          <div style={{ textAlign: "center", marginTop: "16px" }}>
            <button onClick={() => { abortRef.current?.abort(); }} style={{ fontSize: "12px", color: "oklch(0.50 0.06 230)", background: "transparent", border: "1px solid oklch(0.22 0.03 250)", padding: "6px 16px", borderRadius: "6px", cursor: "pointer" }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Step 4: Review & Adjust ──────────────────────────────────────── */}
      {step === "review" && (
        <div>
          {/* Summary bar */}
          {rows.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "20px" }}>
              {[
                { label: "Graded", value: rows.filter((r) => !r.needsReview).length, color: "oklch(0.65 0.15 250)" },
                { label: "Needs Review", value: rows.filter((r) => r.needsReview).length, color: "oklch(0.72 0.18 60)" },
                { label: "Class Avg", value: avg > 0 ? `${avg}%` : "—", color: avg >= 80 ? "oklch(0.68 0.20 145)" : avg >= 65 ? "oklch(0.75 0.18 60)" : "oklch(0.65 0.22 15)" },
                { label: "AI Scored", value: rows.filter((r) => !r.needsReview && !r.manuallyAdjusted).length, color: "oklch(0.68 0.20 195)" },
              ].map((s) => (
                <div key={s.label} style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "8px", padding: "14px 16px", textAlign: "center" }}>
                  <div className="font-display" style={{ fontSize: "22px", fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: "11px", color: "oklch(0.48 0.04 230)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
                </div>
              ))}
            </div>
          )}

          {rows.length === 0 && (
            <div style={{ background: "var(--card)", border: "1px solid oklch(0.25 0.08 15)", borderRadius: "10px", padding: "40px", textAlign: "center", marginBottom: "20px" }}>
              <AlertTriangle size={32} color="oklch(0.65 0.22 15)" style={{ margin: "0 auto 12px", display: "block" }} />
              <h3 style={{ fontSize: "15px", color: "white", marginBottom: "8px" }}>Grading Failed</h3>
              <p style={{ fontSize: "13px", color: "oklch(0.55 0.06 230)" }}>No results were returned. Check your API key configuration.</p>
              <button onClick={() => setStep("parse")} style={{ marginTop: "16px", ...cancelBtnStyle }}>← Back to Parse</button>
            </div>
          )}

          {rows.length > 0 && (
            <>
              <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: "10px", overflow: "hidden", marginBottom: "16px" }}>
                <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h2 style={{ fontSize: "13px", fontWeight: 700, color: "oklch(0.80 0.06 230)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    Results — Click Edit to Adjust
                  </h2>
                  <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                    {rows.filter((r) => r.needsReview).length > 0 && (
                      <span style={{ fontSize: "11px", color: "oklch(0.70 0.16 60)", background: "oklch(0.15 0.05 60)", padding: "2px 8px", borderRadius: "4px", display: "flex", alignItems: "center", gap: "4px" }}>
                        <AlertTriangle size={11} /> {rows.filter((r) => r.needsReview).length} needs manual scoring
                      </span>
                    )}
                    <span style={{ fontSize: "11px", color: "oklch(0.45 0.04 230)" }}>{rows.filter((r) => r.manuallyAdjusted).length} manually adjusted</span>
                  </div>
                </div>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                      <tr style={{ borderBottom: "1px solid var(--border)" }}>
                        {["Student", "Score", "Grade", "Feedback", "Strengths", "Weaknesses", ""].map((h) => (
                          <th key={h} style={{ textAlign: "left", padding: "10px 14px", fontSize: "10px", fontWeight: 700, color: "oklch(0.50 0.04 230)", textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.studentId} style={{ borderBottom: "1px solid oklch(0.14 0.02 250)", background: r.needsReview ? "oklch(0.12 0.03 60 / 0.3)" : "transparent" }}>
                          <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                            <div style={{ fontSize: "13px", fontWeight: 600, color: "oklch(0.85 0.04 230)" }}>{r.studentName}</div>
                            {r.needsReview && (
                              <span style={{ fontSize: "10px", color: "oklch(0.70 0.18 60)", background: "oklch(0.15 0.05 60)", padding: "1px 6px", borderRadius: "3px", display: "inline-flex", alignItems: "center", gap: "3px", marginTop: "2px" }}>
                                <AlertTriangle size={9} /> Needs Review
                              </span>
                            )}
                            {r.manuallyAdjusted && !r.needsReview && (
                              <span style={{ fontSize: "10px", color: "oklch(0.60 0.15 60)", background: "oklch(0.15 0.05 60)", padding: "1px 6px", borderRadius: "3px" }}>Adjusted</span>
                            )}
                          </td>

                          {editingId === r.studentId ? (
                            <>
                              <td style={{ padding: "8px 14px" }}>
                                <input type="number" value={editScore} onChange={(e) => setEditScore(e.target.value)} min="0" max="100" style={{ ...inputStyle, width: "70px" }} />
                              </td>
                              <td style={{ padding: "8px 14px" }}>
                                <Gradebadge grade={scoreToLetter(parseInt(editScore) || 0)} />
                              </td>
                              <td style={{ padding: "8px 14px" }} colSpan={2}>
                                <input value={editFeedback} onChange={(e) => setEditFeedback(e.target.value)} style={{ ...inputStyle, width: "100%", minWidth: "200px" }} />
                              </td>
                              <td style={{ padding: "8px 14px" }} />
                              <td style={{ padding: "8px 14px" }}>
                                <div style={{ display: "flex", gap: "6px" }}>
                                  <button onClick={() => saveEdit(r.studentId)} style={{ padding: "4px 10px", background: "oklch(0.18 0.06 145)", border: "1px solid oklch(0.32 0.10 145)", borderRadius: "5px", cursor: "pointer", color: "oklch(0.68 0.20 145)", fontSize: "11px" }}>Save</button>
                                  <button onClick={() => setEditingId(null)} style={{ padding: "4px 8px", background: "transparent", border: "1px solid oklch(0.22 0.03 250)", borderRadius: "5px", cursor: "pointer", color: "oklch(0.50 0.04 230)", fontSize: "11px" }}><X size={11} /></button>
                                </div>
                              </td>
                            </>
                          ) : (
                            <>
                              <td style={{ padding: "12px 14px" }}>
                                {r.needsReview ? (
                                  <span style={{ fontSize: "12px", color: "oklch(0.55 0.08 60)", fontFamily: "var(--font-mono)" }}>—</span>
                                ) : (
                                  <ScoreBar score={r.score} />
                                )}
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                {r.needsReview ? <span style={{ fontSize: "11px", color: "oklch(0.55 0.08 60)" }}>—</span> : <Gradebadge grade={r.letterGrade} />}
                              </td>
                              <td style={{ padding: "12px 14px", fontSize: "12px", color: r.needsReview ? "oklch(0.55 0.08 60)" : "oklch(0.60 0.04 230)", maxWidth: "180px" }}>
                                {r.needsReview ? (r.aiError ?? "AI error") : r.feedback}
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                                  {r.strengths.slice(0, 2).map((s, i) => (
                                    <span key={i} style={{ fontSize: "11px", color: "oklch(0.62 0.16 145)", background: "oklch(0.13 0.04 145)", padding: "1px 7px", borderRadius: "3px", display: "inline-block" }}>+{s}</span>
                                  ))}
                                </div>
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                                  {r.weaknesses.slice(0, 2).map((w, i) => (
                                    <span key={i} style={{ fontSize: "11px", color: "oklch(0.62 0.18 15)", background: "oklch(0.13 0.05 15)", padding: "1px 7px", borderRadius: "3px", display: "inline-block" }}>−{w}</span>
                                  ))}
                                </div>
                              </td>
                              <td style={{ padding: "12px 14px" }}>
                                <button onClick={() => startEdit(r.studentId)} style={{ padding: "4px 10px", background: r.needsReview ? "oklch(0.18 0.06 60)" : "oklch(0.15 0.03 250)", border: `1px solid ${r.needsReview ? "oklch(0.30 0.10 60)" : "oklch(0.25 0.05 250)"}`, borderRadius: "5px", cursor: "pointer", color: r.needsReview ? "oklch(0.72 0.18 60)" : "oklch(0.60 0.12 250)", fontSize: "11px", display: "flex", alignItems: "center", gap: "4px", whiteSpace: "nowrap" }}>
                                  {r.needsReview ? <><RefreshCw size={11} /> Score</> : <><Edit3 size={11} /> Edit</>}
                                </button>
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "space-between" }}>
                <button onClick={() => setStep("parse")} style={cancelBtnStyle}>← Back</button>
                <button onClick={handleSave} style={{ ...primaryBtnStyle, display: "flex", alignItems: "center", gap: "6px" }}>
                  <Save size={14} /> Save {rows.filter((r) => !r.needsReview || r.score > 0).length} Grades
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

const labelStyle: React.CSSProperties = { display: "block", fontSize: "11px", fontWeight: 600, color: "oklch(0.55 0.04 230)", marginBottom: "5px", textTransform: "uppercase", letterSpacing: "0.06em" };
const inputStyle: React.CSSProperties = { width: "100%", padding: "8px 12px", background: "oklch(0.11 0.018 250)", border: "1px solid oklch(0.22 0.03 250)", borderRadius: "6px", color: "oklch(0.88 0.03 230)", fontSize: "13px", outline: "none" };
const selectStyle: React.CSSProperties = { ...inputStyle, cursor: "pointer" };
const textareaStyle: React.CSSProperties = { ...inputStyle, resize: "vertical" as const, fontFamily: "var(--font-mono)", lineHeight: 1.6, fontSize: "12px" };
const primaryBtnStyle: React.CSSProperties = { padding: "8px 18px", background: "linear-gradient(135deg, oklch(0.55 0.22 250), oklch(0.62 0.20 195))", border: "none", borderRadius: "6px", color: "white", fontSize: "13px", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" as const };
const cancelBtnStyle: React.CSSProperties = { padding: "8px 16px", background: "transparent", border: "1px solid oklch(0.24 0.03 250)", borderRadius: "6px", color: "oklch(0.55 0.04 230)", fontSize: "13px", cursor: "pointer" };
