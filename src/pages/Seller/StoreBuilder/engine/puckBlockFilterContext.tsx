import React, { createContext, useContext } from "react";

export interface PuckBlockFilterContextValue {
  query: string;
}

const PuckBlockFilterContext = createContext<PuckBlockFilterContextValue>({ query: "" });

export const PuckBlockFilterProvider: React.FC<{
  query: string;
  children: React.ReactNode;
}> = ({ query, children }) => (
  <PuckBlockFilterContext.Provider value={{ query }}>
    {children}
  </PuckBlockFilterContext.Provider>
);

export function usePuckBlockFilter(): PuckBlockFilterContextValue {
  return useContext(PuckBlockFilterContext);
}

/** Accent-insensitive substring check for instant block & preset filtering. */
export function normalizeBlockSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesBlockSearch(fields: ReadonlyArray<string | undefined>, rawQuery: string): boolean {
  const q = normalizeBlockSearchText(rawQuery);
  if (!q) return true;
  return fields.some((field) => (field ? normalizeBlockSearchText(field).includes(q) : false));
}
