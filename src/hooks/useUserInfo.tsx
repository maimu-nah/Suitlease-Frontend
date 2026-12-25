import { canSignIn } from "../emailPolicy";
import { useEffect, useState } from "react";
import { api } from "../api";
import { UserRole } from "../types";
import useAuth from "./useAuth";

export default function useUserInfo() {
  const { user, loading } = useAuth();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    uid: string;
    failed?: boolean;
    role: UserRole | null;
    ownerStatus?: "pending" | "approved" | "rejected" | "revoked";
  }>();

  useEffect(() => {
    if (!canSignIn(user)) {
      setResult(undefined);
      return;
    }
    const controller = new AbortController();
    api
      .get("/users/role", { signal: controller.signal, expectedUid: user.uid })
      .then(({ data }) => {
        const role = ["admin", "member", "user"].includes(data.role)
          ? data.role
          : null;
        if (!controller.signal.aborted)
          setResult({
            uid: user.uid,
            role,
            ownerStatus: data.ownerStatus ?? undefined,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResult({ uid: user.uid, role: null, failed: true });
      });
    return () => controller.abort();
  }, [user, attempt]);

  const current =
    canSignIn(user) && result?.uid === user.uid ? result : undefined;
  return {
    retry: current?.failed
      ? () => {
          setResult(undefined);
          setAttempt((n) => n + 1);
        }
      : undefined,
    ownerStatus: current?.ownerStatus,
    role: current?.role ?? null,
    loading: loading || (canSignIn(user) && !current),
  };
}
