import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Habit from "@/models/Habit";
import Goal from "@/models/Goal";
import Task from "@/models/Task";
import Journal from "@/models/Journal";
import Note from "@/models/Note";
import { apiResponse } from "@/lib/utils";

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  await connectDB();
  const userId = session.user.id;
  const [habits, goals, tasks, journal, notes] = await Promise.all([
    Habit.find({ userId }).lean(),
    Goal.find({ userId }).lean(),
    Task.find({ userId }).lean(),
    Journal.find({ userId }).lean(),
    Note.find({ userId }).lean(),
  ]);
  return NextResponse.json(apiResponse(true, { habits, goals, tasks, journal, notes, exportedAt: new Date().toISOString() }));
}
