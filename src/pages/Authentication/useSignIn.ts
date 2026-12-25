import { useState } from "react";
import { useNavigate, type Path } from "react-router";
import { sendEmailVerification } from "firebase/auth";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import { requireVerifiedEmail } from "../../emailPolicy";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";

function profileError(error: unknown) {
  if (!isAxiosError(error)) return "Could not authenticate the profile request. Sign in again.";
  const status = error.response?.status;
  if (!status) return "Could not reach the account server. Check your connection and retry.";
  if (status === 401) return "The server could not verify your sign-in (401). Sign in again.";
  if (status === 403) return "Account access denied (403). Check your sign-in account.";
  if (status === 409) return "An account record conflicts with your profile (409). Contact support.";
  return `Could not save your profile (HTTP ${status}). Please try again later.`;
}

export default function useSignIn(destination: Path | "/apartments" | "/dashboard" | "/for-owners#list-property", listing?: { id: string; search: string }, requestOwnership = false) {
  const { signIn, signInWithGoogle, logOut } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState<"email" | "google" | null>(null);
  const busy = pending !== null;

  async function login(credentials?: { email: string; password: string }) {
    if (busy) return;
    setPending(credentials ? "email" : "google");
    try {
      const { user } = await (credentials ? signIn(credentials.email, credentials.password) : signInWithGoogle());
      if (requireVerifiedEmail && !user.emailVerified) {
        try {
          await sendEmailVerification(user);
          toast("Verify your email before signing in. A new link was sent.");
        } catch (error) {
          const limited = error instanceof Error && "code" in error && error.code === "auth/too-many-requests";
          toast.error(limited
            ? "Too many verification requests. Use the last link or try again later."
            : "Email unverified. Check your inbox. We couldn't send a new link.");
        } finally {
          await logOut();
        }
        return;
      }
      try {
        await api.post("/users", {
          ...(requestOwnership ? { requestOwnership: true } : {}),
          name: user.displayName?.trim().slice(0, 200) || user.email?.split("@")[0],
          photoURL: user.photoURL && user.photoURL.length <= 2048 && /^https?:\/\//i.test(user.photoURL)
            ? user.photoURL : undefined,
        });
      } catch (error) {
        await logOut();
        toast.error(profileError(error));
        return;
      }
      toast.success("Signed in successfully");
      if (listing && /^[a-f0-9]{24}$/i.test(listing.id)) {
        navigate(`/apartment/${listing.id}`, { replace: true, state: { search: listing.search } });
      } else {
        navigate(destination, { replace: true });
      }
    } catch {
      toast.error("Sign-in failed. Please try again.");
    } finally {
      setPending(null);
    }
  }

  return { login, busy, pending };
}
