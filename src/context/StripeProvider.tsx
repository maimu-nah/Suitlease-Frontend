import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";

const key = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
const stripePromise = key ? loadStripe(key) : null;

const StripeProvider = ({ children }:{children:React.ReactNode}) => {
  if (!stripePromise) return <p>Card payments are unavailable.</p>;
  return <Elements stripe={stripePromise}>{children}</Elements>;
};

export default StripeProvider;
