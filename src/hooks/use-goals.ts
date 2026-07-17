import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./use-api";
import { IGoal } from "@/models/Goal";
import { IMilestone } from "@/models/Milestone";

export function useGoals() {
  return useQuery({ queryKey: ["goals"], queryFn: () => apiFetch<IGoal[]>("/api/goals") });
}
export function useCreateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<IGoal>) => apiFetch<IGoal>("/api/goals", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}
export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<IGoal> }) =>
      apiFetch<IGoal>(`/api/goals/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}
export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiFetch(`/api/goals/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["goals"] }),
  });
}
export function useMilestones(goalId: string) {
  return useQuery({
    queryKey: ["milestones", goalId],
    queryFn: () => apiFetch<IMilestone[]>(`/api/goals/${goalId}/milestones`),
    enabled: !!goalId,
  });
}
export function useCreateMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, title }: { goalId: string; title: string }) =>
      apiFetch(`/api/goals/${goalId}/milestones`, { method: "POST", body: JSON.stringify({ title }) }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["milestones", vars.goalId] });
      qc.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}
export function useToggleMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, completed }: { id: string; completed: boolean; goalId: string }) =>
      apiFetch(`/api/milestones/${id}`, { method: "PATCH", body: JSON.stringify({ completed }) }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["milestones", vars.goalId] });
      qc.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}
export function useDeleteMilestone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; goalId: string }) => apiFetch(`/api/milestones/${id}`, { method: "DELETE" }),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["milestones", vars.goalId] });
      qc.invalidateQueries({ queryKey: ["goals"] });
    },
  });
}
