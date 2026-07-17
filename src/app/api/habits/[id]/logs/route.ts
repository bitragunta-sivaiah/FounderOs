import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Habit from "@/models/Habit";
import HabitLog from "@/models/HabitLog";
import { apiResponse, startOfDay } from "@/lib/utils";

const logSchema = z.object({
  date: z.string(),
  completed: z.boolean(),
  value: z.number().optional(),
  note: z.string().optional(),
});

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const logs = await HabitLog.find({ habitId: id, userId: session.user.id }).sort({ date: -1 }).limit(365).lean();
  return NextResponse.json(apiResponse(true, logs));
}

async function recomputeStreak(habitId: string, userId: string) {
  const logs = await HabitLog.find({ habitId, userId, completed: true }).sort({ date: -1 }).lean();
  const dates = new Set(logs.map((l) => startOfDay(l.date).getTime()));
  let current = 0;
  const cursor = startOfDay();
  while (dates.has(cursor.getTime())) {
    current++;
    cursor.setDate(cursor.getDate() - 1);
  }
  let longest = 0;
  let streak = 0;
  const sorted = [...dates].sort((a, b) => a - b);
  for (let i = 0; i < sorted.length; i++) {
    if (i === 0 || sorted[i] - sorted[i - 1] === 86400000) {
      streak++;
    } else {
      streak = 1;
    }
    longest = Math.max(longest, streak);
  }
  longest = Math.max(longest, current);
  await Habit.findByIdAndUpdate(habitId, { currentStreak: current, longestStreak: longest });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = logSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const habit = await Habit.findOne({ _id: id, userId: session.user.id });
  if (!habit) return NextResponse.json(apiResponse(false, null, "Habit not found"), { status: 404 });
  const date = startOfDay(new Date(parsed.data.date));
  const log = await HabitLog.findOneAndUpdate(
    { habitId: id, date },
    { habitId: id, userId: session.user.id, date, completed: parsed.data.completed, value: parsed.data.value, note: parsed.data.note },
    { upsert: true, new: true }
  );
  await recomputeStreak(id, session.user.id);
  return NextResponse.json(apiResponse(true, log));
}
