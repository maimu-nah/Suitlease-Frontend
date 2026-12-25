import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { api } from "../api";
import { Apartment } from "../types";
import useAuth from "./useAuth";

export default function useAgreementApplication() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return async (
    apartment: Apartment,
    application: Record<string, unknown>,
    options?: {
      onError: (message: string) => void;
      onSuccess: () => void;
    },
  ) => {
    const onError = options?.onError ?? toast.error;
    if (!user) {
      toast.error("Please login first to apply.");
      navigate("/login");
      return;
    }

    try {
      const response = await api.post("/agreements", {
        apartmentNo: apartment.apartmentNo,
        application,
      });
      if (response.data.insertedId) {
        options?.onSuccess();
        Swal.fire({
          icon: "success",
          title: "Application sent!",
          text: "Your agreement application is now pending.",
        });
        return;
      }
      onError("Could not confirm the application. Check your agreements.");
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      onError(err.response?.data?.message || "Failed to apply for agreement.");
    }
  };
}
