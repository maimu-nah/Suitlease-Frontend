import { requireVerifiedEmail } from "../../emailPolicy";
import { auth } from "../../Firebase/firebase.config";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { FaGoogle } from "react-icons/fa";
import toast from "react-hot-toast";
import Navbar from "../../Components/Navbar";
import Footer from "../../Components/Footer";
import { api } from "../../api";
import useAuth from "../../hooks/useAuth";
import { sendEmailVerification } from "firebase/auth";
import { isAxiosError } from "axios";

function profileError(error: unknown) {
  if (!isAxiosError(error)) return "Could not authenticate the profile request. Sign in again.";
  const status = error.response?.status;
  if (!status) return "Could not reach the account server. Check your connection and retry.";
  if (status === 401) return "The server could not verify your sign-in (401). Sign in again.";
  if (status === 403) return "Account access denied (403). Check your sign-in account.";
  if (status === 409) return "An account record conflicts with your profile (409). Contact support.";
  return `Could not save your profile (HTTP ${status}). Please try again later.`;
}

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { signIn, signInWithGoogle, logOut } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  async function login(google = false) {
    if (busy) return;
    setBusy(true);
    try {
      const { user } = await (google ? signInWithGoogle() : signIn(email, password));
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
      navigate("/dashboard", { replace: true });
    } catch {
      toast.error("Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Navbar />
      <div className="py-10 flex items-center justify-center bg-[#f9fafb] px-4">
        <div className="w-full max-w-md bg-white shadow-xl rounded-xl p-8 space-y-6">
          <h2 className="text-2xl font-bold text-center text-gray-800">Login</h2>

          {!auth && <p role="status">Sign-in and registration are unavailable until Firebase is configured.</p>}
          <form onSubmit={event => { event.preventDefault(); void login(); }} className="space-y-4">
            <div>
              <label className="block mb-1 font-medium text-gray-700">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input input-bordered w-full"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label className="block mb-1 font-medium text-gray-700">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input input-bordered w-full"
                placeholder="••••••••"
              />
            </div>

            <button disabled={!auth || busy} type="submit" className="btn btn-outline w-full">
              Login
            </button>
          </form>


          <div className="divider">OR</div>

          <button
            disabled={!auth || busy} onClick={() => login(true)}
            className="btn w-full flex items-center gap-2 border border-gray-300"
          >
            <FaGoogle className="text-lg" />
            Continue with Google
          </button>

          <p className="text-sm text-center text-gray-600">
            Don’t have an account?{" "}
            <Link to="/register" className="font-semibold hover:underline">
              Register here
            </Link>
          </p>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Login;
