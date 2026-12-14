import { createContext, useContext, type ReactNode } from "react";
import useGoals, { type GoalsApi } from "../hooks/useGoals";

const PageContext = createContext<GoalsApi | null>(null);

// Shares the goals state (see hooks/useGoals.ts) with every page.
export function PageContextProvider({ children }: { children: ReactNode }) {
  const goals = useGoals();
  return <PageContext.Provider value={goals}>{children}</PageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePageContext(): GoalsApi {
  const value = useContext(PageContext);
  if (!value) throw new Error("usePageContext must be used inside <PageContextProvider>");
  return value;
}
