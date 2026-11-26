import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useToast } from "../components/ui/Toast";
import { applyMove } from "../lib/board";
import { api, ApiError } from "./client";
import { useProbabilities, useToday } from "./meta";
import type {
  ActivityEntry,
  Contact,
  ContactDetail,
  Dashboard,
  DeleteImpact,
  DeleteKind,
  Deal,
  OrganizationDetail,
  OrganizationListItem,
  Stage,
  TimelineEntry,
} from "./types";

const PATHS = { organization: "organizations", contact: "contacts", deal: "deals" } as const;

export const useOrganizations = () =>
  useQuery({ queryKey: ["organizations"], queryFn: () => api.get<OrganizationListItem[]>("/organizations") });
export const useOrganization = (id: number) =>
  useQuery({
    queryKey: ["organization", id],
    queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`),
    retry: false,
  });
export const useContacts = () => useQuery({ queryKey: ["contacts"], queryFn: () => api.get<Contact[]>("/contacts") });
export const useContact = (id: number) =>
  useQuery({ queryKey: ["contact", id], queryFn: () => api.get<ContactDetail>(`/contacts/${id}`), retry: false });
export const useDeals = () => useQuery({ queryKey: ["deals"], queryFn: () => api.get<Deal[]>("/deals") });
export const useDeal = (id: number) =>
  useQuery({ queryKey: ["deal", id], queryFn: () => api.get<Deal>(`/deals/${id}`), retry: false });
export const useTimeline = (kind: "contact" | "deal", id: number) =>
  useQuery({
    queryKey: ["timeline", kind, id],
    queryFn: () => api.get<TimelineEntry[]>(`/${PATHS[kind]}/${id}/timeline`),
  });
export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("/dashboard") });
export const useDeleteImpact = (kind: DeleteKind, id: number, enabled = true) =>
  useQuery({
    enabled,
    queryKey: ["impact", kind, id],
    queryFn: () => api.get<DeleteImpact>(`/${PATHS[kind]}/${id}/delete-impact`),
    gcTime: 0,
    retry: false,
  });

/** After any save, everything on screen that might show the change is fetched again. */
const refreshAll = (qc: QueryClient) => qc.invalidateQueries();

export function useSaveRecord<T>(kind: DeleteKind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Record<string, unknown> }) =>
      id === undefined ? api.post<T>(`/${PATHS[kind]}`, values) : api.patch<T>(`/${PATHS[kind]}/${id}`, values),
    onSuccess: () => refreshAll(qc),
  });
}

export function useDeleteRecord(kind: DeleteKind) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/${PATHS[kind]}/${id}`),
    // Everything else is fetched again, but not the deleted record's own queries: it's gone, so asking
    // for it would only produce a 404 while the dialog or page is still closing.
    onSuccess: (_data, id) =>
      qc.invalidateQueries({
        predicate: ({ queryKey: [name, a, b] }) =>
          !((name === kind || name === "impact") && (a === id || (name === "impact" && b === id))) &&
          !(name === "timeline" && a === kind && b === id),
      }),
  });
}

export function useSaveActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, values }: { id?: number; values: Record<string, unknown> }) =>
      id === undefined
        ? api.post<ActivityEntry>("/activities", values)
        : api.patch<ActivityEntry>(`/activities/${id}`, values),
    onSuccess: () => refreshAll(qc),
  });
}

export function useDeleteActivity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.delete(`/activities/${id}`),
    onSuccess: () => refreshAll(qc),
  });
}

const message = (error: unknown) =>
  error instanceof ApiError ? error.message : "Something went wrong. Please try again.";

/** Board move: the cards change before the server replies, and go back with a message if it refuses. */
export function useMoveDeal() {
  const qc = useQueryClient();
  const toast = useToast();
  const today = useToday();
  const probabilities = useProbabilities();
  return useMutation({
    mutationFn: ({ dealId, stage, index }: { dealId: number; stage: Stage; index: number }) =>
      api.post<Deal>(`/deals/${dealId}/move`, { stage, index }),
    onMutate: async ({ dealId, stage, index }) => {
      await qc.cancelQueries({ queryKey: ["deals"] });
      const previous = qc.getQueryData<Deal[]>(["deals"]);
      if (previous) qc.setQueryData(["deals"], applyMove(previous, dealId, stage, index, { today, probabilities }));
      return { previous };
    },
    onError: (error, _vars, context) => {
      if (context?.previous) qc.setQueryData(["deals"], context.previous);
      toast.error(`That move didn't work. ${message(error)}`);
    },
    onSettled: () => refreshAll(qc),
  });
}

/** Ticking a follow-up on and off: it leaves or joins the lists at once. */
export function useToggleFollowUp() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ id, done }: { id: number; done: boolean }) =>
      api.patch<ActivityEntry>(`/activities/${id}`, { done }),
    onMutate: async ({ id, done }) => {
      await Promise.all([qc.cancelQueries({ queryKey: ["dashboard"] }), qc.cancelQueries({ queryKey: ["timeline"] })]);
      const dashboard = qc.getQueryData<Dashboard>(["dashboard"]);
      const timelines = qc.getQueriesData<TimelineEntry[]>({ queryKey: ["timeline"] });
      if (dashboard && done) {
        const keep = (list: ActivityEntry[]) => list.filter((a) => a.id !== id);
        qc.setQueryData<Dashboard>(["dashboard"], {
          ...dashboard,
          follow_ups: { overdue: keep(dashboard.follow_ups.overdue), upcoming: keep(dashboard.follow_ups.upcoming) },
        });
      }
      qc.setQueriesData<TimelineEntry[]>({ queryKey: ["timeline"] }, (list) =>
        list?.map((e) => (e.kind === "activity" && e.id === id ? { ...e, done } : e)),
      );
      return { dashboard, timelines };
    },
    onError: (error, _vars, context) => {
      if (context?.dashboard) qc.setQueryData(["dashboard"], context.dashboard);
      context?.timelines.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(`Couldn't update the follow-up. ${message(error)}`);
    },
    onSettled: () => refreshAll(qc),
  });
}
