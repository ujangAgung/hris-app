import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore, hasRole, AuthUser } from "@/store/authStore";

interface ProtectedRouteProps {
  children: React.ReactNode;
  roles?: AuthUser["role"][];
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !hasRole(user, ...roles)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
