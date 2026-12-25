import { canSignIn } from "./emailPolicy";
import axios from "axios";
import { auth } from "./Firebase/firebase.config";

declare module "axios" {
  interface AxiosRequestConfig {
    expectedUid?: string;
  }
}

const baseURL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:5000" : "/");
export const publicApi = axios.create({ baseURL, timeout: 15000 });
export const api = axios.create({ baseURL, timeout: 15000 });

api.interceptors.request.use(async config => {
  const user = auth?.currentUser ?? null;
  if (!canSignIn(user)) throw new Error("Sign-in required");
  if (config.expectedUid && config.expectedUid !== user.uid) throw new Error("Account changed");
  config.headers.Authorization = "Bearer " + await user.getIdToken();
  return config;
});

api.interceptors.response.use(response => response, async error => {
  if (error.response?.status === 401 && auth?.currentUser) {
    const user = auth.currentUser;
    if (error.config.headers.Authorization === "Bearer " + await user.getIdToken()
        && auth.currentUser === user) await auth.signOut();
  }
  throw error;
});
