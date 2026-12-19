import React, { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Spinner } from "./ui/Spinner";
import { ROLES, UserRole } from "../constants/roles";
import { safeLogger } from "../utils/logger";

interface AppGuardProps {
  requireAuth?: boolean;
  allowedRoles?: UserRole[];
  children?: ReactNode;
}

export const AppGuard: React.FC<AppGuardProps> = ({ requireAuth = false, allowedRoles, children }) => {
  const { currentUser, userProfile, loading } = useAuth();
  const location = useLocation();

  const actualRequireAuth = Boolean(requireAuth || (allowedRoles && allowedRoles.length > 0));

  // Public routes (actualRequireAuth === false) must NEVER block on Auth loading spinner.
  if (actualRequireAuth && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-transparent">
        <Spinner size="lg" />
      </div>
    );
  }

  if (actualRequireAuth && !currentUser) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  if (actualRequireAuth && currentUser && !currentUser.emailVerified && location.pathname !== "/verify-email") {
    return <Navigate to="/verify-email" replace />;
  }

  const activeRole = userProfile?.role as UserRole | undefined;

  if (allowedRoles && allowedRoles.length > 0) {
    const isAllowed = Boolean(
      activeRole && (
        allowedRoles.includes(activeRole) ||
        (activeRole === "superadmin" && (allowedRoles.includes(ROLES.ADMIN) || allowedRoles.includes("admin" as UserRole)))
      )
    );

    if (!isAllowed) {
      safeLogger.warn(`[Security Alert AppGuard] Unauthorized or missing role "${activeRole}" for user ${currentUser?.email}`);
      return <Navigate to="/" replace />;
    }
  }

  return children ? <>{children}</> : <Outlet />;
};
