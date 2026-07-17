import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Habit from "@/models/Habit";
import HabitLog from "@/models/HabitLog";
import Goal from "@/models/Goal";
import Task from "@/models/Task";
import { apiResponse, startOfDay } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  await connectDB();
  const userId = session.user.id;

  const [habits, goals, tasks] = await Promise.all([
    Habit.find({ userId }).lean(),
    Goal.find({ userId }).lean(),
    Task.find({ userId }).lean(),
  ]);

  const since = new Date();
  since.setDate(since.getDate() - 84);
  const logs = await HabitLog.find({ userId, date: { $gte: since } }).lean();

  const heatmap: Record<string, number> = {};
  logs.forEach((l) => {
    if (!l.completed) return;
    const key = startOfDay(l.date).toISOString().slice(0, 10);
    heatmap[key] = (heatmap[key] || 0) + 1;
  });

  const weekly: { day: string; completed: number; total: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = startOfDay(d).toISOString().slice(0, 10);
    const dayLogs = logs.filter((l) => startOfDay(l.date).toISOString().slice(0, 10) === key);
    weekly.push({
      day: d.toLocaleDateString("en-US", { weekday: "short" }),
      completed: dayLogs.filter((l) => l.completed).length,
      total: habits.length,
    });
  }

  const taskByStatus = ["todo", "in_progress", "completed", "archived"].map((status) => ({
    status,
    count: tasks.filter((t) => t.status === status).length,
  }));

  const goalByStatus = ["not_started", "in_progress", "completed", "on_hold"].map((status) => ({
    status,
    count: goals.filter((g) => g.status === status).length,
  }));

  const totalHabitLogs = logs.length;
  const completedHabitLogs = logs.filter((l) => l.completed).length;

  return NextResponse.json(
    apiResponse(true, {
      summary: {
        totalHabits: habits.length,
        totalGoals: goals.length,
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.status === "completed").length,
        habitCompletionRate: totalHabitLogs ? Math.round((completedHabitLogs / totalHabitLogs) * 100) : 0,
        avgGoalProgress: goals.length ? Math.round(goals.reduce((s, g) => s + g.progress, 0) / goals.length) : 0,
      },
      heatmap,
      weekly,
      taskByStatus,
      goalByStatus,
    })
  );
}
