import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * PrivateRoute — protects pages from unauthenticated access.
 * Now uses AuthContext instead of direct localStorage access.
 */
function PrivateRoute({ children }) {
  const { isAuth } = useAuth();
  const location   = useLocation();

  if (!isAuth) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

export default PrivateRoute;
