import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./use-api";

export interface AnalyticsData {
  summary: {
    totalHabits: number;
    totalGoals: number;
    totalTasks: number;
    completedTasks: number;
    habitCompletionRate: number;
    avgGoalProgress: number;
  };
  heatmap: Record<string, number>;
  weekly: { day: string; completed: number; total: number }[];
  taskByStatus: { status: string; count: number }[];
  goalByStatus: { status: string; count: number }[];
}

export function useAnalytics() {
  return useQuery({ queryKey: ["analytics"], queryFn: () => apiFetch<AnalyticsData>("/api/analytics") });
}
