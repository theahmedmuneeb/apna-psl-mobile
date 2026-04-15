import type { Session, User } from "@supabase/supabase-js";
import React, {
    ReactNode,
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";
import { supabase } from "@/lib/supabase";

function isInvalidRefreshTokenError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("message" in error)) {
    return false;
  }

  const message = String(error.message).toLowerCase();
  return message.includes("invalid refresh token") || message.includes("refresh token not found");
}

interface AuthContextType {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  profileExists: boolean | null;
  setProfileExists: React.Dispatch<React.SetStateAction<boolean | null>>;
  profileGateRefreshNonce: number;
  refreshProfileGate: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileExists, setProfileExists] = useState<boolean | null>(null);
  const [profileGateRefreshNonce, setProfileGateRefreshNonce] = useState(0);

  const refreshProfileGate = () => {
    setProfileGateRefreshNonce((prev) => prev + 1);
  };

  useEffect(() => {
    let isMounted = true;

    const resetAuthState = async () => {
      // Local sign out clears persisted tokens without depending on a valid remote refresh token.
      await supabase.auth.signOut({ scope: "local" });

      if (!isMounted) {
        return;
      }

      setSession(null);
      setUser(null);
      setProfileExists(null);
      setIsLoading(false);
    };

    const bootstrapSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();

        if (!isMounted) {
          return;
        }

        if (error) {
          if (isInvalidRefreshTokenError(error)) {
            await resetAuthState();
            return;
          }

          setIsLoading(false);
          return;
        }

        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
        setProfileExists(null);
        setIsLoading(false);
      } catch (error) {
        if (!isMounted) {
          return;
        }

        if (isInvalidRefreshTokenError(error)) {
          await resetAuthState();
          return;
        }

        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void bootstrapSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setProfileExists(null);
      setIsLoading(false);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    let { error } = await supabase.auth.signOut();

    if (error && isInvalidRefreshTokenError(error)) {
      const localResult = await supabase.auth.signOut({ scope: "local" });
      error = localResult.error;
    }

    if (error) {
      throw error;
    }
  };

  const value: AuthContextType = {
    session,
    user,
    isLoading,
    isAuthenticated: !!session,
    profileExists,
    setProfileExists,
    profileGateRefreshNonce,
    refreshProfileGate,
    signOut,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
