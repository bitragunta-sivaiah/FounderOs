import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Habit from "@/models/Habit";
import HabitLog from "@/models/HabitLog"; 
import { apiResponse, startOfDay } from "@/lib/utils"; // 👈 IMPORT startOfDay

const habitSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  category: z.string().default("Personal"),
  type: z.enum(["boolean", "numeric"]).default("boolean"),
  targetValue: z.number().positive().optional(),
  unit: z.string().optional(),
  frequency: z.enum(["daily", "weekly", "monthly", "custom"]).default("daily"),
  customDays: z.array(z.number()).optional(),
  order: z.number().default(0),
});

export async function GET() {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  
  await connectDB();
  
  // 1. Fetch habits ordered by the custom order field
  const habits = await Habit.find({ userId: session.user.id, archived: false })
    .sort({ order: 1, createdAt: -1 })
    .lean();
    
  // 2. Fetch today's logs for this user
  const todayStr = new Date().toISOString().split("T")[0];
  
  // 👈 FIX: Convert the string back through startOfDay to match the exact Date object created by your POST route
  const todayDate = startOfDay(new Date(todayStr)); 
  
  const todaysLogs = await HabitLog.find({ 
    userId: session.user.id, 
    date: todayDate // Now passing the Date object, not a string
  }).lean();

  // 3. Attach completion status to each habit
  const habitsWithStatus = habits.map(habit => {
    const logForToday = todaysLogs.find(log => log.habitId.toString() === habit._id.toString());
    return {
      ...habit,
      isCompletedToday: logForToday ? logForToday.completed : false,
      todayLogId: logForToday ? logForToday._id : null
    };
  });

  return NextResponse.json(apiResponse(true, habitsWithStatus));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  
  const body = await req.json();
  const parsed = habitSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  
  await connectDB();
  const habit = await Habit.create({ ...parsed.data, userId: session.user.id });
  return NextResponse.json(apiResponse(true, habit), { status: 201 });
}