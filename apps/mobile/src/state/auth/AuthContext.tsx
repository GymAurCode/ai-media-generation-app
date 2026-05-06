import { createContext, useContext } from "react";

export type User = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  plan: "free" | "pro";
  subscriptionStatus: string;
  role: "user" | "admin";
  disabled: boolean;
};

export type AuthState =
  | { status: "loading" }
  | { status: "signed_out" }
  | { status: "signed_in"; accessToken: string; refreshToken: string; user: User };

export const AuthContext = createContext<{
  auth: AuthState;
  setAuth: (s: AuthState) => void;
} | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("AuthContext missing");
  return ctx;
}

