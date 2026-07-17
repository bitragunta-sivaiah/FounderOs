import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import Habit from "@/models/Habit";
import HabitLog from "@/models/HabitLog";
import { apiResponse } from "@/lib/utils";

const updateSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  description: z.string().max(500).optional(),
  category: z.string().optional(),
  type: z.enum(["boolean", "numeric"]).optional(),
  targetValue: z.number().positive().optional(),
  unit: z.string().optional(),
  frequency: z.enum(["daily", "weekly", "monthly", "custom"]).optional(),
  customDays: z.array(z.number()).optional(),
  archived: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(apiResponse(false, null, parsed.error.issues[0].message), { status: 400 });
  await connectDB();
  const habit = await Habit.findOneAndUpdate({ _id: id, userId: session.user.id }, parsed.data, { new: true });
  if (!habit) return NextResponse.json(apiResponse(false, null, "Habit not found"), { status: 404 });
  return NextResponse.json(apiResponse(true, habit));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) return NextResponse.json(apiResponse(false, null, "Unauthorized"), { status: 401 });
  const { id } = await params;
  await connectDB();
  const habit = await Habit.findOneAndDelete({ _id: id, userId: session.user.id });
  if (!habit) return NextResponse.json(apiResponse(false, null, "Habit not found"), { status: 404 });
  await HabitLog.deleteMany({ habitId: id });
  return NextResponse.json(apiResponse(true, { id }));
}
