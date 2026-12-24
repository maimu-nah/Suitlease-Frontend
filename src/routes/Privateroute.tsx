import { canSignIn } from "../emailPolicy";
import { Navigate, useLocation } from "react-router";
import useAuth from "../hooks/useAuth";
import React from "react";

const PrivateRoute = ({ children }:{children:React.ReactNode}) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <span>Loading...</span>;
  if (!canSignIn(user)) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
};

export default PrivateRoute;
