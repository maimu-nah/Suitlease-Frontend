import { Navigate } from "react-router";
import useAuth from "../../hooks/useAuth";
import useUserInfo from "../../hooks/useUserInfo";
import PaymentHistory from "./PaymentHistory";
import LoadingPage, { AccessRetry } from "../../Components/LoadingPage";

export default function AccountPage({
  section,
}: {
  section: "agreements" | "payments";
}) {
  const { user } = useAuth();
  const { role, loading, retry } = useUserInfo();
  if (loading) return <LoadingPage />;
  if (retry) return <AccessRetry retry={retry} />;
  if (!role)
    return (
      <p role="alert" className="p-8">
        Could not load your account.
      </p>
    );
  if (section === "payments")
    return <PaymentHistory key={user?.uid} role={role} />;
  if (role === "admin")
    return <Navigate replace to="/dashboard/admin/requests" />;

  return <Navigate replace to={"/dashboard/" + role + "/leases"} />;
}
