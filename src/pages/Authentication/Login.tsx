import { auth } from "../../Firebase/firebase.config";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { FcGoogle } from "react-icons/fc";
import { FiArrowRight, FiEye, FiEyeOff, FiLock, FiMail } from "react-icons/fi";
import useSignIn from "./useSignIn";
import AuthLayout from "./AuthLayout";
import { field, action } from "./authStyles";

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { state } = useLocation();
  const { login, busy, pending } = useSignIn(state?.tenantSignup ? "/apartments" : state?.ownerRequest ? "/for-owners#list-property" : "/dashboard", state?.apartmentReturn, state?.ownerSignup === true || state?.ownerRequest === true);

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your SuiteLease account.">
      <form onSubmit={event => { event.preventDefault(); void login({ email, password }); }} className="space-y-[min(var(--gap),1.25rem)]">
        <div>
          <label htmlFor="email" className="mb-2 block text-sm font-semibold">Email address</label>
          <div className={field}>
            <FiMail aria-hidden="true" />
            <input id="email" name="email" type="email" autoComplete="username" required
              value={email} onChange={event => setEmail(event.target.value)}
              placeholder="you@example.com" className="min-w-0 flex-1 py-3 pr-4 text-brand-navy outline-none" />
          </div>
        </div>
        <div>
          <label htmlFor="password" className="mb-2 block text-sm font-semibold">Password</label>
          <div className={field}>
            <FiLock aria-hidden="true" />
            <input id="password" name="password" type={showPassword ? "text" : "password"}
              autoComplete="current-password" required value={password}
              onChange={event => setPassword(event.target.value)} placeholder="Enter your password"
              className="min-w-0 flex-1 py-3 text-brand-navy outline-none" />
            <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(value => !value)}
              className="grid size-12 cursor-pointer place-items-center rounded-xl hover:text-brand-rust">
              {showPassword ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
            </button>
          </div>
        </div>
        <button disabled={!auth || busy} type="submit"
          className={`${action} bg-brand-navy text-white enabled:hover:bg-brand-ink`}>
          {pending === "email" ? "Signing in…" : "Login"} <FiArrowRight aria-hidden="true" />
        </button>
      </form>

      <div className="my-[min(var(--gap),1.5rem)] flex items-center gap-4 text-sm text-brand-muted">
        <span className="h-px flex-1 bg-brand-line" />or<span className="h-px flex-1 bg-brand-line" />
      </div>
      <button type="button" disabled={!auth || busy} onClick={() => void login()}
        className={`${action} border border-brand-line bg-white enabled:hover:border-brand-navy`}>
        <FcGoogle aria-hidden="true" size={21} />
        {pending === "google" ? "Connecting to Google…" : "Continue with Google"}
      </button>
      <p className="mt-[min(var(--gap),1.75rem)] text-center text-sm text-brand-muted">
        New to SuiteLease?{" "}
        <Link to="/register" state={{ ownerRole: state?.ownerRequest || state?.ownerSignup, ownerRequest: state?.ownerRequest, apartmentReturn: state?.apartmentReturn }} className="font-semibold text-brand-rust underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
