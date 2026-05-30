import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { clearAuthStorage, getAuthSession, isTokenExpired } from "../../api";

function ProtectedRoute({ children, role = "user" }) {
  const location = useLocation();
  const { token, user } = getAuthSession();

  if (!token || isTokenExpired(token)) {
    clearAuthStorage();
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const allowedRoles = {
    user: ["user", "admin"],
    artist: ["artist", "admin"],
    admin: ["admin"],
  };

  const currentRole = user?.role;
  if (!allowedRoles[role]?.includes(currentRole)) {
    clearAuthStorage();
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;
