import LoadingPage, { AccessRetry } from "../Components/LoadingPage";
import useUserInfo from "../hooks/useUserInfo";
import React from "react";
import { UserRole } from "../types";

interface RoleRouteProps{
  children:React.ReactNode;
  allowedRole:UserRole;
}

const RoleRoute = ({ children, allowedRole }: RoleRouteProps) => {
  const { role, loading, retry } = useUserInfo();

  if (loading) return <LoadingPage label="Checking access" />;
  if (retry) return <AccessRetry retry={retry} />;

  if (role !== allowedRole) return <h1>Access Denied</h1>;

  return children;
};

export default RoleRoute;

