import { useEffect, useState } from "react";
import { TrendingUp, AlertCircle, BarChart3 } from "lucide-react";

const TEAL = "oklch(0.65 0.18 185)";

interface DataPoint {
  date: string;
  score: number;
  assignmentTitle: string;
}

interface ClassroomProgress {
  classroomId: string;
  classroomName: string;
  dataPoints: DataPoint[];
}

function MiniChart({ dataPoints }: { dataPoints: DataPoint[] }) {
  if (dataPoints.length === 0) return null;

  const W = 400;
  const H = 120;
  const PAD = { top: 10, right: 16, bottom: 28, left: 36 };
  const chartW = W - PAD.left - PAD.right;
  const chartH = H - PAD.top - PAD.bottom;

  const scores = dataPoints.map((d) => d.score);
  const minScore = Math.max(0, Math.min(...scores) - 10);
  const maxScore = Math.min(100, Math.max(...scores) + 10);
  const range = maxScore - minScore || 20;

  const toX = (i: number) => (dataPoints.length === 1 ? chartW / 2 : (i / (dataPoints.length - 1)) * chartW);
  const toY = (s: number) => chartH - ((s - minScore) / range) * chartH;

  const pts = dataPoints.map((d, i) => [toX(i), toY(d.score)] as [number, number]);
  const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0]},${p[1]}`).join(" ");
  const areaPath = pts.length > 0
    ? `${linePath} L${pts[pts.length - 1][0]},${chartH} L${pts[0][0]},${chartH} Z`
    : "";

  const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  const trend = scores.length > 1 ? scores[scores.length - 1] - scores[0] : 0;

  return (
    <div>
      {/* Stats row */}
      <div style={{ display: "flex", gap: "20px", marginBottom: "16px" }}>
        {[
          { label: "Avg Score", value: `${avg}%` },
          { label: "Latest", value: `${scores[scores.length - 1]}%` },
          { label: "Submissions", value: dataPoints.length },
          { label: "Trend", value: trend >= 0 ? `+${trend}` : `${trend}`, positive: trend >= 0 },
        ].map((s) => (
          <div key={s.label}>
            <div style={{ fontSize: "18px", fontWeight: 700, color: "positive" in s ? (s.positive ? "#10b981" : "#f43f5e") : TEAL }}>
              {s.value}
            </div>
            <div style={{ fontSize: "10px", color: "oklch(0.45 0.04 230)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* SVG chart */}
      <div style={{ overflowX: "auto" }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", maxWidth: W, height: H, display: "block" }}
        >
          <defs>
            <linearGradient id={`area-${dataPoints[0].date}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="oklch(0.65 0.18 185)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="oklch(0.65 0.18 185)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          <g transform={`translate(${PAD.left},${PAD.top})`}>
            {/* Gridlines */}
            {[0, 25, 50, 75, 100].map((v) => {
              const y = toY(v);
              if (y < 0 || y > chartH) return null;
              return (
                <g key={v}>
                  <line x1={0} y1={y} x2={chartW} y2={y} stroke="oklch(0.20 0.02 230)" strokeWidth={1} />
                  <text x={-6} y={y + 4} textAnchor="end" fontSize={9} fill="oklch(0.40 0.03 230)">{v}</text>
                </g>
              );
            })}

            {/* Area fill */}
            {pts.length > 1 && (
              <path d={areaPath} fill={`url(#area-${dataPoints[0].date})`} />
            )}

            {/* Line */}
            <path d={linePath} fill="none" stroke={TEAL} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

            {/* Points */}
            {pts.map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r={4} fill={TEAL} stroke="oklch(0.11 0.02 230)" strokeWidth={2} />
                {/* X label */}
                {dataPoints.length <= 8 && (
                  <text
                    x={x}
                    y={chartH + 18}
                    textAnchor="middle"
                    fontSize={8}
                    fill="oklch(0.40 0.03 230)"
                  >
                    {dataPoints[i].assignmentTitle.slice(0, 6)}…
                  </text>
                )}
              </g>
            ))}
          </g>
        </svg>
      </div>

      {/* Assignment list */}
      <div style={{ marginTop: "12px", display: "flex", flexDirection: "column", gap: "4px" }}>
        {dataPoints.slice().reverse().map((dp, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "7px 12px",
              background: "oklch(0.09 0.02 230)",
              borderRadius: "6px",
              fontSize: "12px",
            }}
          >
            <span style={{ color: "oklch(0.65 0.04 230)", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {dp.assignmentTitle}
            </span>
            <span style={{ color: "oklch(0.40 0.03 230)", marginLeft: "12px", flexShrink: 0, fontSize: "11px" }}>
              {new Date(dp.date).toLocaleDateString()}
            </span>
            <span style={{
              marginLeft: "12px",
              fontWeight: 700,
              color: dp.score >= 90 ? "#10b981" : dp.score >= 75 ? "#06b6d4" : dp.score >= 60 ? "#f59e0b" : "#f43f5e",
              flexShrink: 0,
              width: "36px",
              textAlign: "right",
            }}>
              {dp.score}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StudentProgress() {
  const [progress, setProgress] = useState<ClassroomProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/student/progress", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setProgress(d.data ?? []);
      })
      .catch(() => setError("Failed to load progress"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ maxWidth: "800px" }}>
      <div style={{ marginBottom: "28px" }}>
        <h1 className="font-display" style={{ fontSize: "22px", fontWeight: 800, color: "white", letterSpacing: "0.04em", marginBottom: "4px" }}>
          MY PROGRESS
        </h1>
        <p style={{ fontSize: "13px", color: "oklch(0.55 0.04 230)" }}>
          Score trends across your classes
        </p>
      </div>

      {loading && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {[1, 2].map((i) => (
            <div key={i} style={{ height: "200px", borderRadius: "12px", background: "oklch(0.12 0.02 230)", animation: "pulse 1.5s infinite" }} />
          ))}
        </div>
      )}

      {error && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "14px 16px", background: "oklch(0.18 0.06 15)", borderRadius: "10px", border: "1px solid oklch(0.30 0.12 15)", color: "#f87171", fontSize: "13px" }}>
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {!loading && !error && progress.length === 0 && (
        <div
          style={{
            textAlign: "center",
            padding: "60px 24px",
            background: "oklch(0.11 0.02 230)",
            borderRadius: "12px",
            border: "1px solid oklch(0.17 0.02 230)",
          }}
        >
          <BarChart3 size={40} color="oklch(0.35 0.04 230)" style={{ margin: "0 auto 14px" }} />
          <div style={{ fontSize: "15px", fontWeight: 600, color: "oklch(0.50 0.04 230)", marginBottom: "6px" }}>No graded work yet</div>
          <div style={{ fontSize: "13px", color: "oklch(0.38 0.03 230)" }}>
            Submit assignments and your score trend will appear here.
          </div>
        </div>
      )}

      {!loading && progress.map((cp) => (
        <div
          key={cp.classroomId}
          style={{
            marginBottom: "20px",
            background: "oklch(0.11 0.02 230)",
            borderRadius: "12px",
            border: "1px solid oklch(0.18 0.04 185)",
            padding: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "8px",
                background: "oklch(0.18 0.08 185)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TrendingUp size={15} color={TEAL} />
            </div>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "white" }}>{cp.classroomName}</div>
              <div style={{ fontSize: "11px", color: "oklch(0.45 0.04 230)" }}>{cp.dataPoints.length} graded assignment{cp.dataPoints.length !== 1 ? "s" : ""}</div>
            </div>
          </div>

          <MiniChart dataPoints={cp.dataPoints} />
        </div>
      ))}

      <style>{`@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }`}</style>
    </div>
  );
}
