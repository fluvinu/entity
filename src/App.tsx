import { Routes, Route, Navigate, useLocation } from "react-router";
import { AuthProvider, useAuth } from "@/lib/auth";
import PageRenderer from "./pages/PageRenderer";
import EntityEditor from "./pages/EntityEditor";
import EntityDetail from "./pages/EntityDetail";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public auth routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Protected app routes */}
      <Route
        path="/entities/new"
        element={
          <RequireAuth>
            <div className="p-6">
              <EntityEditor />
            </div>
          </RequireAuth>
        }
      />
      <Route
        path="/entities/:id"
        element={
          <RequireAuth>
            <div className="p-6">
              <EntityDetail />
            </div>
          </RequireAuth>
        }
      />
      <Route
        path="/entities/:id/edit"
        element={
          <RequireAuth>
            <div className="p-6">
              <EntityEditor />
            </div>
          </RequireAuth>
        }
      />

      {/* Everything else → dynamic page renderer */}
      <Route
        path="*"
        element={
          <RequireAuth>
            <PageRenderer />
          </RequireAuth>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-background text-foreground">
        <AppRoutes />
      </div>
    </AuthProvider>
  );
}
