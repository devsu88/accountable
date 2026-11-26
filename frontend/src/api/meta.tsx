import { createContext, useContext, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { Meta, Stage } from "./types";

const MetaContext = createContext<Meta | null>(null);

/** Holds the page back until the server has said what today is and what the stages are. */
export function MetaProvider({
  children,
  loading,
  failed,
}: {
  children: ReactNode;
  loading: ReactNode;
  failed: ReactNode;
}) {
  const query = useQuery({ queryKey: ["meta"], queryFn: () => api.get<Meta>("/meta"), staleTime: 60_000 });
  if (query.data) return <MetaContext.Provider value={query.data}>{children}</MetaContext.Provider>;
  return query.isError ? failed : loading;
}

export function useMeta(): Meta {
  const meta = useContext(MetaContext);
  if (!meta) throw new Error("useMeta needs a MetaProvider");
  return meta;
}

/** The server's date, so late and due wording never depend on the browser's clock. */
export const useToday = () => useMeta().today;

export function useProbabilities(): Record<Stage, number> {
  const { stages } = useMeta();
  return Object.fromEntries(stages.map((s) => [s.key, s.probability])) as Record<Stage, number>;
}
