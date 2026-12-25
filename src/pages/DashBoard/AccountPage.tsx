import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import { api } from "../../api";
import useUserInfo from "../../hooks/useUserInfo";
import { Agreement } from "../../types";
import useAuth from "../../hooks/useAuth";
import PaymentHistory from "./PaymentHistory";

function CurrentAgreement() {
  const [agreement, setAgreement] = useState<Agreement | null>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api.get<Agreement>("/api/agreements", { signal: controller.signal })
      .then(({ data }) => setAgreement(data?._id ? data : null))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, []);

  if (failed) return <p role="alert">Could not load your agreement.</p>;
  if (agreement === undefined) return <p>Loading agreement...</p>;
  if (!agreement) return <p>No agreements yet. <Link className="underline" to="/apartments">Browse apartments</Link></p>;

  const status = agreement.accepted == null ? agreement.status : agreement.accepted ? "Approved" : "Declined";
  return (
    <article className="space-y-2 rounded-xl border border-stone-200 p-6">
      <h2 className="text-xl font-semibold">Apartment {agreement.apartmentNo}</h2>
      <p>Block {agreement.block ?? agreement.blockName} · Floor {agreement.floor ?? agreement.floorNo}</p>
      <p>Monthly rent · USD {agreement.rent}</p>
      <p>Status · {status}</p>
    </article>
  );
}

export default function AccountPage({ section }: { section: "agreements" | "payments" }) {
  const { user } = useAuth();
  const { role, loading } = useUserInfo();
  if (loading) return <p className="p-8">Loading account...</p>;
  if (!role) return <p role="alert" className="p-8">Could not load your account.</p>;
  if (section === "payments") return <PaymentHistory key={user?.uid} role={role} />;
  if (role === "admin") return <Navigate replace to="/dashboard/admin/requests" />;

  return (
    <main className="mx-auto min-h-[55vh] max-w-4xl px-5 py-12">
      <h1 className="mb-6 text-3xl font-semibold">Agreements</h1>
      <CurrentAgreement />
    </main>
  );
}
