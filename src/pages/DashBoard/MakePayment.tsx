import StripeProvider from "../../context/StripeProvider";
import CheckoutForm from "./CheckoutForm";
import useAuth from "../../hooks/useAuth";

export default function MakePayment() {
  const { user } = useAuth();
  return (
    <section className="p-6 bg-white rounded shadow-md max-w-xl mx-auto">
      <h2 className="text-xl font-bold mb-4">Pay current month's rent</h2>
      <p className="mb-4">{user?.email}</p>
      <StripeProvider>
        <CheckoutForm key={user?.uid} />
      </StripeProvider>
    </section>
  );
}
