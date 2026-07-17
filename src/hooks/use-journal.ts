import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./use-api";
import { IJournal } from "@/models/Journal";

export function useJournalEntries(q?: string) {
  return useQuery({
    queryKey: ["journal", q],
    queryFn: () => apiFetch<IJournal[]>(`/api/journal${q ? `?q=${encodeURIComponent(q)}` : ""}`),
  });
}
export function useCreateJournal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<IJournal>) => apiFetch<IJournal>("/api/journal", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["journal"] }),
  });
}
export function useUpdateJournal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<IJournal> }) =>
      apiFetch<IJournal>(`/api/journal/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["journal"] }),
  });
}
export function useDeleteJournal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/journal/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["journal"] }),
  });
}
