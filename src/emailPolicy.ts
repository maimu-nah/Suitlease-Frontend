import type { User } from "firebase/auth";

export const requireVerifiedEmail = !import.meta.env.DEV;

export function canSignIn(user: User | null): user is User {
  return !!user?.email && (!requireVerifiedEmail || user.emailVerified);
}
