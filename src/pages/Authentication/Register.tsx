import { api } from "../../api";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import { FiEye, FiEyeOff, FiUser } from "react-icons/fi";
import { sendEmailVerification, updateProfile } from "firebase/auth";
import toast from "react-hot-toast";
import { requireVerifiedEmail } from "../../emailPolicy";
import { auth } from "../../Firebase/firebase.config";
import useAuth from "../../hooks/useAuth";
import AuthLayout from "./AuthLayout";
import { FcGoogle } from "react-icons/fc";
import { HiOutlineOfficeBuilding } from "react-icons/hi";
import useSignIn from "./useSignIn";

interface RegisterForm {
  name: string;
  email: string;
  password: string;
}

const input = "w-full rounded-lg border border-brand-line bg-white px-4 py-3 text-base shadow-sm outline-none focus:border-brand-rust focus:ring-2 focus:ring-brand-peach";
const action = "flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:opacity-60";
const label = "mb-2 block text-sm font-semibold";
const passwordHint = "Use at least 6 characters with uppercase and lowercase letters.";

export default function Register() {
  const { state } = useLocation();
  const [tenant, setTenant] = useState(state?.ownerRole !== true);
  const { login, busy } = useSignIn(tenant ? "/apartments" : state?.ownerRequest ? "/for-owners#list-property" : "/dashboard", state?.apartmentReturn, !tenant);
  const [showPassword, setShowPassword] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterForm>();
  const { createUser, logOut } = useAuth();
  const navigate = useNavigate();

  async function onSubmit({ name, email, password }: RegisterForm) {
    try {
      const { user } = await createUser(email.trim(), password);
      try {
        await updateProfile(user, { displayName: name.trim() });
        if (requireVerifiedEmail) {
          await sendEmailVerification(user);
          toast.success("Verify your email, then sign in.");
        } else {
          if (!tenant) await api.post("/users", { name: name.trim(), requestOwnership: true });
          toast.success("Account created. Sign in to continue.");
        }
      } catch {
        toast.error("Account created, but setup was incomplete. Please sign in.");
      } finally {
        await logOut();
      }
      navigate("/login", { replace: true, state: { tenantSignup: tenant, ownerSignup: !tenant, ownerRequest: !tenant && state?.ownerRequest, apartmentReturn: state?.apartmentReturn } });
    } catch (error) {
      const duplicate = (error as { code?: string })?.code === "auth/email-already-in-use";
      toast.error(duplicate ? "Email is already in use." : "Registration failed. Please try again.");
    }
  }

  const disabled = !auth || busy || isSubmitting;
  return (
    <AuthLayout signup title="Get started" subtitle="Join as a tenant or request owner access for admin review.">
      <div className="space-y-[clamp(0.625rem,calc(6dvh_-_2rem),1.5rem)]">
        <fieldset disabled={busy || isSubmitting} className="flex rounded-full border border-brand-line p-1">
          <legend className="sr-only">I am joining as a</legend>
          {[
            { name: "Tenant", icon: FiUser, isTenant: true },
            { name: "Property Owner", icon: HiOutlineOfficeBuilding, isTenant: false },
          ].map(({ name, icon: Icon, isTenant }) => (
            <label key={name} className="flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1 rounded-full text-sm font-medium transition-colors has-checked:bg-brand-navy has-checked:text-white has-focus-visible:ring-2 has-focus-visible:ring-brand-orange sm:gap-2">
              <input type="radio" className="sr-only" name="account-type" checked={tenant === isTenant}
                onChange={() => setTenant(isTenant)} />
              <Icon size={17} aria-hidden="true" />{name}
            </label>
          ))}
        </fieldset>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-[clamp(0.625rem,calc(6dvh_-_2rem),1.25rem)]">
          <div>
            <label htmlFor="name" className={label}>Full name</label>
            <input id="name" autoComplete="name" placeholder="Your full name" className={input}
              required maxLength={200} aria-invalid={!!errors.name} aria-describedby={errors.name && "name-error"}
              {...register("name", { validate: value => !!value.trim() || "Enter your name." })} />
            {errors.name && <p id="name-error" role="alert" className="mt-1 text-sm text-brand-rust">{errors.name.message}</p>}
          </div>
          <div>
            <label htmlFor="email" className={label}>Email</label>
            <input id="email" type="email" autoComplete="email" required placeholder="name@example.com"
              className={input} {...register("email")} />
          </div>
          <div>
            <label htmlFor="password" className={label}>Password</label>
            <div className="relative">
              <input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password"
                required placeholder="••••••••••••" className={`${input} pr-12`} aria-describedby="password-hint"
                aria-invalid={!!errors.password}
                {...register("password", { pattern: /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/ })} />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(value => !value)}
                className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center text-brand-muted hover:text-brand-rust">
                {showPassword ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
              </button>
            </div>
            <p id="password-hint" role={errors.password ? "alert" : undefined}
              className={errors.password ? "mt-2 text-sm text-brand-rust" : "sr-only"}>{passwordHint}</p>
          </div>
          <button disabled={disabled} type="submit" className={`${action} bg-brand-navy text-white enabled:hover:bg-brand-ink`}>
            {isSubmitting ? "Creating account…" : "Create account"}
          </button>
        </form>
        <div className="flex items-center gap-4 text-sm text-brand-muted">
          <span className="h-px flex-1 bg-brand-line" />or<span className="h-px flex-1 bg-brand-line" />
        </div>
        <button disabled={disabled} type="button" onClick={() => void login()}
          className={`${action} border border-brand-line bg-white shadow-sm enabled:hover:border-brand-navy`}>
          <FcGoogle aria-hidden="true" size={20} />{busy ? "Connecting to Google…" : "Continue with Google"}
        </button>
        <p className="text-center text-sm text-brand-muted">
          Already have an account?{" "}
          <Link to="/login" state={{ ownerSignup: !tenant, ownerRequest: !tenant && state?.ownerRequest, apartmentReturn: state?.apartmentReturn }} className="font-semibold text-brand-navy underline underline-offset-2 hover:text-brand-rust">Log in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
