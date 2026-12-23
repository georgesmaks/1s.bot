"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CredentialConfidence = "high" | "low" | "none";

export type CredentialSessionState = {
  key: string;
  providerId: string | null;
  confidence: CredentialConfidence;
};

type CredentialSessionContextValue = CredentialSessionState & {
  setCredential: (value: CredentialSessionState) => void;
  updateKey: (key: string) => void;
  clearCredential: () => void;
};

const emptyCredential: CredentialSessionState = {
  key: "",
  providerId: null,
  confidence: "none",
};

const CredentialSessionContext = createContext<CredentialSessionContextValue | null>(null);

export function CredentialSessionProvider({ children }: { children: ReactNode }) {
  const [credential, setCredentialState] = useState<CredentialSessionState>(emptyCredential);

  const setCredential = useCallback((value: CredentialSessionState) => {
    setCredentialState({
      key: value.key.slice(0, 4096),
      providerId: value.providerId,
      confidence: value.confidence,
    });
  }, []);

  const updateKey = useCallback((key: string) => {
    setCredentialState(current => ({
      ...current,
      key: key.slice(0, 4096),
      providerId: null,
      confidence: "none",
    }));
  }, []);

  const clearCredential = useCallback(() => {
    setCredentialState(emptyCredential);
  }, []);

  const value = useMemo(
    () => ({ ...credential, setCredential, updateKey, clearCredential }),
    [credential, setCredential, updateKey, clearCredential],
  );

  return (
    <CredentialSessionContext.Provider value={value}>
      {children}
    </CredentialSessionContext.Provider>
  );
}

export function useCredentialSession() {
  const value = useContext(CredentialSessionContext);
  if (!value) throw new Error("useCredentialSession must be used inside CredentialSessionProvider.");
  return value;
}
