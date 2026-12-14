import React, { createContext, useContext } from "react";
import useGoals from "../hooks/useGoals";

const PageContext = createContext(null);

// Shares the goals state (see hooks/useGoals.js) with every page.
function PageContextProvider({ children }) {
  const goals = useGoals();
  return <PageContext.Provider value={goals}>{children}</PageContext.Provider>;
}

function usePageContext() {
  const value = useContext(PageContext);
  if (!value) throw new Error("usePageContext must be used inside <PageContextProvider>");
  return value;
}

export { PageContext, PageContextProvider, usePageContext };
