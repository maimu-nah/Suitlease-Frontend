import StripeProvider from "../../context/StripeProvider";
import CheckoutForm from "./CheckoutForm";
import useAuth from "../../hooks/useAuth";

export default function MakePayment() {
  const { user } = useAuth();
  return (
    <StripeProvider>
      <CheckoutForm key={user?.uid} email={user?.email ?? undefined} />
    </StripeProvider>
  );
}
