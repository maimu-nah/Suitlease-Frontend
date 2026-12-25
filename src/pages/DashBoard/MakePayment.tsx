import StripeProvider from "../../context/StripeProvider";
import CheckoutForm from "./CheckoutForm";
import useAuth from "../../hooks/useAuth";

export default function MakePayment({ invoiceId }: { invoiceId?: string }) {
  const { user } = useAuth();
  return (
    <StripeProvider>
      <CheckoutForm
        invoiceId={invoiceId}
        key={user?.uid}
        email={user?.email ?? undefined}
      />
    </StripeProvider>
  );
}
