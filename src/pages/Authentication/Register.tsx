import { requireVerifiedEmail } from "../../emailPolicy";
import { auth } from "../../Firebase/firebase.config";
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { sendEmailVerification, updateProfile } from 'firebase/auth';
import toast from 'react-hot-toast';
import useAuth from '../../hooks/useAuth';
import Navbar from '../../Components/Navbar';
import Footer from '../../Components/Footer';

interface RegisterForm{
  name:string;
  email:string;
  password:string;
  photoURL?:string;
}

const Register = () => {
  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>();
  const { createUser, logOut } = useAuth();
  const navigate = useNavigate();

const onSubmit = async (data: RegisterForm) => {
  try {
    const { user } = await createUser(data.email, data.password);
    try {
      await updateProfile(user, { displayName: data.name, photoURL: data.photoURL || null });
      if (requireVerifiedEmail) {
        await sendEmailVerification(user);
        toast.success('Verify your email, then sign in.');
      } else {
        toast.success('Account created. Sign in to continue.');
      }
    } catch {
      toast.error('Account created, but setup was incomplete. Please sign in.');
    } finally {
      await logOut();
    }
    navigate('/login'); 
  } catch (error) {
    const err=error as {code?:string};
    if (err.code === 'auth/email-already-in-use') {
      toast.error('Email is already in use');
    } else {
      toast.error('Registration failed');
    }

  }
};


  return (
    <div>
      <Navbar></Navbar>
    <div className="card bg-base-100 w-full max-w-sm shadow-2xl mx-auto my-4">
      <div className="card-body">
        <h1 className="text-3xl font-bold text-center mb-3">Create an Account</h1>

        {!auth && <p role="status">Sign-in and registration are unavailable until Firebase is configured.</p>}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          {/* Name */}
          <label className="label">Name</label>
          <input
            type="text"
            {...register('name', { required: true })}
            className="input input-bordered w-full"
            placeholder="Your Name"
          />
          {errors.name && <p className="text-red-500">Name is required</p>}

          {/* Email */}
          <label className="label">Email</label>
          <input
            type="email"
            {...register('email', { required: true })}
            className="input input-bordered w-full"
            placeholder="Email"
          />
          {errors.email && <p className="text-red-500">Email is required</p>}

          {/* Photo URL */}
          <label className="label">Photo URL (optional)</label>
          <input
            type="url" pattern="https?://.+"
            {...register('photoURL')}
            className="input input-bordered w-full"
            placeholder="Photo URL (from imgbb)"
          />

          {/* Password */}
          <label className="label">Password</label>
          <input
            type="password"
            {...register('password', {
              required: true,
              minLength: 6,
              pattern: /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/
            })}
            className="input input-bordered w-full"
            placeholder="Password"
          />
          {errors.password?.type === 'required' && <p className="text-red-500">Password is required</p>}
          {errors.password?.type === 'minLength' && <p className="text-red-500">Password must be at least 6 characters</p>}
          {errors.password?.type === 'pattern' && <p className="text-red-500">Password must have uppercase and lowercase letter</p>}

          <button disabled={!auth} className="btn btn-outline w-full mt-2">Register</button>
        </form>

        <p className="text-center mt-2">
          Already have an account? <Link to="/login" className="text-gray-900 font-semibold underline">Login</Link>
        </p>

        

      </div>
    </div>
    <Footer></Footer>
    </div>

  );
};

export default Register;
