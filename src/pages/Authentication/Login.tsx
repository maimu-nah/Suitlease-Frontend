import { auth } from "../../Firebase/firebase.config";
import { useState } from "react";
import { Link, useLocation, type Path } from "react-router";
import { sendPasswordResetEmail } from "firebase/auth";
import toast from "react-hot-toast";
import { FcGoogle } from "react-icons/fc";
import { FiArrowRight, FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi";
import useSignIn from "./useSignIn";
import AuthLayout from "./AuthLayout";
import { field, action } from "./authStyles";

function returnPath(from?: Path) {
  if (
    !from ||
    typeof from.pathname !== "string" ||
    !/^\/(?:visits|agreements|payments|notifications|dashboard(?:\/[a-z-]+){0,2})\/?$/i.test(
      from.pathname,
    )
  )
    return "/dashboard";
  return { pathname: from.pathname, search: from.search, hash: from.hash };
}

const Login = () => {
  const [resetting, setResetting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { state } = useLocation();
  const destination = state?.tenantSignup
    ? "/apartments"
    : state?.ownerRequest
      ? "/for-owners#list-property"
      : returnPath(state?.from);
  const {
    login,
    busy: signingIn,
    pending,
  } = useSignIn(
    destination,
    state?.apartmentReturn,
    state?.ownerSignup === true || state?.ownerRequest === true,
  );
  const busy = signingIn || resetting;

  async function resetPassword(form: HTMLFormElement | null) {
    const input = form?.elements.namedItem("email");
    if (
      !auth ||
      busy ||
      !(input instanceof HTMLInputElement) ||
      !input.reportValidity()
    )
      return;
    setResetting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      if (!(
        error instanceof Error &&
        "code" in error &&
        error.code === "auth/user-not-found"
      )) {
        toast.error("Couldn't request a reset link. Please try again later.");
        return;
      }
    } finally {
      setResetting(false);
    }
    toast.success(
      "If this account exists, check your inbox for a password reset link.",
    );
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your SuiteLease account."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void login({ email, password });
        }}
        className="space-y-[min(var(--gap),1.25rem)]"
      >
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold">
            Email address
          </label>
          <div className={field}>
            <FiMail aria-hidden="true" />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="min-w-0 flex-1 py-3 pr-4 text-brand-navy outline-none"
            />
          </div>
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
            <label htmlFor="password">Password</label>
            <button
              type="button"
              disabled={!auth || busy}
              onClick={(event) => void resetPassword(event.currentTarget.form)}
              className="text-brand-rust hover:underline disabled:opacity-60"
            >
              {resetting ? "Sending link..." : "Forgot password?"}
            </button>
          </div>
          <div className={field}>
            <FiLock aria-hidden="true" />
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              className="min-w-0 flex-1 py-3 text-brand-navy outline-none"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}
              className="grid size-12 cursor-pointer place-items-center rounded-xl hover:text-brand-rust"
            >
              {showPassword ? (
                <FiEyeOff aria-hidden="true" />
              ) : (
                <FiEye aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
        <button
          disabled={!auth || busy}
          type="submit"
          className={`${action} bg-brand-navy text-white enabled:hover:bg-brand-ink`}
        >
          {pending === "email" ? "Signing in…" : "Login"}{" "}
          <FiArrowRight aria-hidden="true" />
        </button>
      </form>

      <div className="my-[min(var(--gap),1.5rem)] flex items-center gap-4 text-sm text-brand-muted">
        <span className="h-px flex-1 bg-brand-line" />
        or
        <span className="h-px flex-1 bg-brand-line" />
      </div>
      <button
        type="button"
        disabled={!auth || busy}
        onClick={() => void login()}
        className={`${action} border border-brand-line bg-white enabled:hover:border-brand-navy`}
      >
        <FcGoogle aria-hidden="true" size={21} />
        {pending === "google"
          ? "Connecting to Google…"
          : "Continue with Google"}
      </button>
      <p className="mt-[min(var(--gap),1.75rem)] text-center text-sm text-brand-muted">
        New to SuiteLease?{" "}
        <Link
          to="/register"
          state={{
            ownerRole: state?.ownerRequest || state?.ownerSignup,
            ownerRequest: state?.ownerRequest,
            apartmentReturn: state?.apartmentReturn,
          }}
          className="font-semibold text-brand-rust underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
