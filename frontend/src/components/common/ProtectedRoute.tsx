import { Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useReturnState } from "../../hooks/useReturnPath";
import { LNavigate } from "./LLink";

interface ProtectedRouteProps {
  allowedRoles?: string[];
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, user } = useAuth();
  const returnState = useReturnState();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-lg">
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LNavigate to="/login" state={returnState} replace />;
  }

  if (
    allowedRoles &&
    allowedRoles.length > 0 &&
    !allowedRoles.some((role) => user?.roles.includes(role))
  ) {
    return <LNavigate to="/" replace />;
  }

  return <Outlet />;
}
