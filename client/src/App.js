import { CssBaseline, ThemeProvider } from "@mui/material";
import { createTheme }     from "@mui/material/styles";
import { useMemo }         from "react";
import { useSelector }     from "react-redux";
import {
  BrowserRouter, Navigate, Route, Routes,
} from "react-router-dom";
import { themeSettings }   from "theme";

import Layout            from "scenes/layout";
import Landing           from "scenes/landing";
import Login             from "scenes/auth/Login";
import Signup            from "scenes/auth/Signup";
import Dashboard         from "scenes/dashboard";
import AssessmentNodes   from "scenes/nodes";
import DiagnosticLedger  from "scenes/ledger";
import AuditPipeline     from "scenes/audits";
import Notifications     from "scenes/notifications";
import HealthOverview    from "scenes/charts/overview";
import RiskMatrix        from "scenes/charts/riskmatrix";
import Breakdown         from "scenes/charts/breakdown";
import Geography         from "scenes/charts/geography";
import Benchmarks        from "scenes/charts/benchmarks";
import CompareEntities   from "scenes/charts/compare";
import RecoveryVelocity  from "scenes/charts/recovery";
import ErrorBoundary     from "components/ErrorBoundary";
import ProtectedRoute    from "components/ProtectedRoute";

function App() {
  const mode  = useSelector((s) => s.global.mode);
  const token = useSelector((s) => s.global.token);
  const theme = useMemo(
    () => createTheme(themeSettings(mode)),
    [mode]
  );

  return (
    <div className="app">
      <BrowserRouter>
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <Routes>

            {/* PUBLIC */}
            <Route path="/"       element={<Landing />} />
            <Route
              path="/login"
              element={token
                ? <Navigate to="/dashboard" replace />
                : <Login />
              }
            />
            <Route
              path="/signup"
              element={token
                ? <Navigate to="/dashboard" replace />
                : <Signup />
              }
            />

            {/* PROTECTED */}
            <Route
              element={
                <ProtectedRoute>
                  <ErrorBoundary>
                    <Layout />
                  </ErrorBoundary>
                </ProtectedRoute>
              }
            >
              <Route
                path="/dashboard"
                element={<Dashboard />}
              />
              <Route
                path="/nodes"
                element={<AssessmentNodes />}
              />
              <Route
                path="/ledger"
                element={<DiagnosticLedger />}
              />
              <Route
                path="/audits"
                element={<AuditPipeline />}
              />
              <Route
                path="/notifications"
                element={<Notifications />}
              />
              <Route
                path="/charts/overview"
                element={<HealthOverview />}
              />
              <Route
                path="/charts/risk-matrix"
                element={<RiskMatrix />}
              />
              <Route
                path="/charts/breakdown"
                element={<Breakdown />}
              />
              <Route
                path="/geography"
                element={<Geography />}
              />
              <Route
                path="/charts/benchmarks"
                element={<Benchmarks />}
              />
              <Route
                path="/charts/compare"
                element={<CompareEntities />}
              />
              <Route
                path="/charts/recovery"
                element={<RecoveryVelocity />}
              />
            </Route>

            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />
          </Routes>
        </ThemeProvider>
      </BrowserRouter>
    </div>
  );
}

export default App;