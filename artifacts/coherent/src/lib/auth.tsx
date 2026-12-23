import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SIGNED_OUT_EVENT, apiFetch, postJson } from "./api";
import { takeTurns } from "./take-turns";

/** open: the server does not require sign-in. */
type AuthStatus = { state: "open" | "signed_in" | "signed_out" | "not_configured"; missing?: string[]; temporary?: boolean };

type Auth = {
  state: AuthStatus["state"] | "loading" | "unreachable";
  missing: string[];
  /** No database is connected yet, so work is only kept for a while. */
  temporary: boolean;
  signIn: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
};

const AuthContext = createContext<Auth | null>(null);
const KEY = ["auth"];

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const { data, isPending, refetch } = useQuery({
    queryKey: KEY,
    queryFn: async () => {
      const status = (await (await apiFetch("/api/auth/status", { quiet: true })).json()) as AuthStatus;
      if (status.temporary) takeTurns();
      return status;
    },
    staleTime: Infinity,
    throwOnError: false,
  });

  useEffect(() => {
    const onSignedOut = () => client.setQueryData<AuthStatus>(KEY, { state: "signed_out" });
    window.addEventListener(SIGNED_OUT_EVENT, onSignedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, onSignedOut);
  }, [client]);

  return (
    <AuthContext.Provider
      value={{
        state: data?.state ?? (isPending ? "loading" : "unreachable"),
        missing: data?.missing ?? [],
        temporary: data?.temporary ?? false,
        signIn: async (password) => {
          await postJson("/api/auth/login", { password }, { quiet: true });
          await refetch();
        },
        signOut: async () => {
          await postJson("/api/auth/logout", {});
          client.clear();
          client.setQueryData<AuthStatus>(KEY, { state: "signed_out" });
        },
        retry: () => void refetch(),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth needs an AuthProvider above it");
  return auth;
}
