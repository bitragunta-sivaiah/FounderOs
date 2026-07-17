"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAnalytics } from "@/hooks/use-analytics";

const COLORS = ["#a3a3a3", "#525252", "#171717", "#e5e5e5"];
const STATUS_LABEL: Record<string, string> = { todo: "To Do", in_progress: "In Progress", completed: "Completed", archived: "Archived", not_started: "Not started", on_hold: "On hold" };

export default function AnalyticsPage() {
  const { data, isLoading } = useAnalytics();

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-5xl grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-32" />)}
      </div>
    );
  }

  const { summary, weekly, taskByStatus, goalByStatus, heatmap } = data;
  const heatmapDays = Object.entries(heatmap).sort(([a], [b]) => a.localeCompare(b));
  const maxHeat = Math.max(1, ...heatmapDays.map(([, v]) => v));

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Analytics</h1>
        <p className="text-sm text-neutral-500">Your productivity, visualized.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Habit completion", value: `${summary.habitCompletionRate}%` },
          { label: "Avg. goal progress", value: `${summary.avgGoalProgress}%` },
          { label: "Tasks completed", value: `${summary.completedTasks}/${summary.totalTasks}` },
          { label: "Active habits", value: summary.totalHabits },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-5">
              <p className="text-xs text-neutral-500">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Weekly habit completion</CardTitle></CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weekly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                <XAxis dataKey="day" fontSize={12} axisLine={false} tickLine={false} />
                <YAxis fontSize={12} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="completed" fill="#171717" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Task status distribution</CardTitle></CardHeader>
          <CardContent className="h-64 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={taskByStatus.filter((t) => t.count > 0)} dataKey="count" nameKey="status" innerRadius={50} outerRadius={80} paddingAngle={2}>
                  {taskByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v, n) => [v, STATUS_LABEL[String(n)] || String(n)]} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Goal status</CardTitle></CardHeader>
          <CardContent className="h-56 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={goalByStatus} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="status" width={100} fontSize={12} tickFormatter={(v) => STATUS_LABEL[v] || v} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [v, "Goals"]} />
                <Bar dataKey="count" fill="#404040" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Habit heatmap (last 12 weeks)</CardTitle></CardHeader>
          <CardContent className="pt-2">
            <div className="grid grid-cols-12 gap-1">
              {heatmapDays.map(([date, count]) => (
                <div
                  key={date}
                  title={`${date}: ${count} completed`}
                  className="aspect-square rounded-sm"
                  style={{ backgroundColor: `rgba(23,23,23,${Math.min(1, count / maxHeat)})` }}
                />
              ))}
              {heatmapDays.length === 0 && <p className="col-span-12 text-xs text-neutral-400">No activity logged yet</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
