import { Route, Switch, Redirect, useLocation } from "wouter";
import { useEffect } from "react";
import { Provider } from "./components/provider";
import { AgentFeedback, RunableBadge } from "@runablehq/website-runtime";
import { Layout } from "./components/Layout";
import { StudentLayout } from "./components/StudentLayout";
import Dashboard from "./pages/Dashboard";
import Classrooms from "./pages/Classrooms";
import Lessons from "./pages/Lessons";
import Assignments from "./pages/Assignments";
import ImportGrade from "./pages/ImportGrade";
import Insights from "./pages/Insights";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Join from "./pages/Join";
import StudentClasses from "./pages/student/StudentClasses";
import StudentAssignments from "./pages/student/StudentAssignments";
import StudentProgress from "./pages/student/StudentProgress";
import { useAuthStore } from "./store/auth";

// Bootstrap: check session on load
function AuthBootstrap() {
  const { setUser, setInitialized } = useAuthStore();

  useEffect(() => {
    fetch("/api/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data: any) => {
        setUser(data.data ?? null);
      })
      .catch(() => setUser(null))
      .finally(() => setInitialized(true));
  }, []);

  return null;
}

// Loading screen
function LoadingScreen() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--background)" }}>
      <div style={{ fontSize: "13px", color: "oklch(0.55 0.06 230)", fontFamily: "var(--font-mono)" }}>
        Authenticating…
      </div>
    </div>
  );
}

// Protected route that also enforces role
function Protected({ children, role }: { children: React.ReactNode; role?: "teacher" | "student" }) {
  const { user, initialized } = useAuthStore();
  const [location] = useLocation();

  if (!initialized) return <LoadingScreen />;

  if (!user) {
    return <Redirect to={`/login?redirect=${encodeURIComponent(location)}`} />;
  }

  // Role mismatch — redirect to correct portal
  if (role && user.role !== role) {
    if (user.role === "student") return <Redirect to="/student/classes" />;
    return <Redirect to="/" />;
  }

  return <>{children}</>;
}

// Root redirect by role
function RootRedirect() {
  const { user, initialized } = useAuthStore();
  if (!initialized) return <LoadingScreen />;
  if (!user) return <Redirect to="/login" />;
  if (user.role === "student") return <Redirect to="/student/classes" />;
  return <Redirect to="/dashboard" />;
}

function App() {
  return (
    <Provider>
      <AuthBootstrap />
      <Switch>
        {/* Public auth routes */}
        <Route path="/login" component={Login} />
        <Route path="/signup" component={Signup} />
        <Route path="/join/:code" component={Join} />

        {/* Root — redirect by role */}
        <Route path="/">
          <RootRedirect />
        </Route>

        {/* Student portal */}
        <Route path="/student/:rest*">
          <Protected role="student">
            <StudentLayout>
              <Switch>
                <Route path="/student/classes" component={StudentClasses} />
                <Route path="/student/assignments" component={StudentAssignments} />
                <Route path="/student/progress" component={StudentProgress} />
                <Route><Redirect to="/student/classes" /></Route>
              </Switch>
            </StudentLayout>
          </Protected>
        </Route>

        {/* Teacher portal */}
        <Route>
          <Protected role="teacher">
            <Layout>
              <Switch>
                <Route path="/dashboard" component={Dashboard} />
                <Route path="/classrooms" component={Classrooms} />
                <Route path="/lessons" component={Lessons} />
                <Route path="/assignments" component={Assignments} />
                <Route path="/import-grade" component={ImportGrade} />
                <Route path="/insights" component={Insights} />
                <Route><Redirect to="/dashboard" /></Route>
              </Switch>
            </Layout>
          </Protected>
        </Route>
      </Switch>
      {import.meta.env.DEV && <AgentFeedback />}
      {<RunableBadge />}
    </Provider>
  );
}

export default App;
