import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./use-api";
import { IHabit } from "@/models/Habit";
import { IHabitLog } from "@/models/HabitLog";

export function useHabits() {
  return useQuery({ 
    queryKey: ["habits"], 
    queryFn: () => apiFetch<IHabit[]>("/api/habits") 
  });
}

export function useCreateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<IHabit>) => apiFetch<IHabit>("/api/habits", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

export function useUpdateHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<IHabit> }) =>
      apiFetch<IHabit>(`/api/habits/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

export function useDeleteHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/habits/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["habits"] }),
  });
}

export function useHabitLogs(habitId: string) {
  return useQuery({
    queryKey: ["habit-logs", habitId],
    queryFn: () => apiFetch<IHabitLog[]>(`/api/habits/${habitId}/logs`),
    enabled: !!habitId,
  });
}

export function useLogHabit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ habitId, date, completed, value }: { habitId: string; date: string; completed: boolean; value?: number }) =>
      apiFetch(`/api/habits/${habitId}/logs`, { method: "POST", body: JSON.stringify({ date, completed, value }) }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["habits"] });
      qc.invalidateQueries({ queryKey: ["habit-logs", vars.habitId] });
      qc.invalidateQueries({ queryKey: ["analytics"] });
    },
  });
}