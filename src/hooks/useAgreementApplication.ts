import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { api } from "../api";
import { Apartment } from "../types";
import useAuth from "./useAuth";

export default function useAgreementApplication() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return async (apartment: Apartment) => {
    if (!user) {
      toast.error("Please login first to apply.");
      navigate("/login");
      return;
    }

    try {
      const response = await api.post("/agreements", { apartmentNo: apartment.apartmentNo });
      if (response.data.insertedId) {
        Swal.fire({
          icon: "success",
          title: "Application sent!",
          text: "Your agreement application is now pending.",
        });
      }
    } catch (error) {
      const err=error as {response?: {data?:{message?:string}}};
      toast.error(err.response?.data?.message || "Failed to apply for agreement.");
    }
  };
}
