import { Navigate, useLocation } from "react-router-dom";
import { useSessionStore } from "./session";
import { PageFallback } from "../components/PageFallback";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSessionStore();
  const location = useLocation();
  if (loading) return <PageFallback />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
