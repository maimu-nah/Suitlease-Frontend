import LoadingPage, { AccessRetry } from "../../Components/LoadingPage";
import { Navigate } from "react-router";
import useUserInfo from "../../hooks/useUserInfo";

const DashboardRedirect = () => {
  const { role, loading, ownerStatus, retry } = useUserInfo();

  if (loading) return <LoadingPage label="Opening your dashboard" />;
  if (retry) return <AccessRetry retry={retry} />;

  if (role && role !== "admin" && ownerStatus) return <Navigate to="/dashboard/owner" replace />;
  if (role === "user") return <Navigate to="/dashboard/user" replace />;
  if (role === "member") return <Navigate to="/dashboard/member" replace />;
  if (role === "admin") return <Navigate to="/dashboard/admin" replace />;

  return <div className="text-red-500">Unknown role or access denied</div>;
};

export default DashboardRedirect;

